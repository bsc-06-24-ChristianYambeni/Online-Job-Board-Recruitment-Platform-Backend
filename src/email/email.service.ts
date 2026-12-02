import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  private createTransporter(): Transporter {
    const user = this.configService.get<string>('SMTP_USER');
    const password = this.configService.get<string>('SMTP_PASSWORD');
    const clientId = this.configService.get<string>('SMTP_CLIENT_ID');
    const clientSecret = this.configService.get<string>('SMTP_CLIENT_SECRET');
    const refreshToken = this.configService.get<string>('SMTP_REFRESH_TOKEN');
    const host = this.configService.get<string>('SMTP_HOST', 'smtp.gmail.com');
    const port = Number(this.configService.get<string>('SMTP_PORT') ?? 465);
    const secureSetting = this.configService.get<string>('SMTP_SECURE');
    const secure =
      secureSetting === undefined
        ? port === 465
        : secureSetting.toLowerCase() === 'true';

    if (!user) {
      throw new Error(
        'SMTP configuration is missing. Set SMTP_USER and SMTP_PASSWORD or configure Gmail OAuth.',
      );
    }

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('SMTP_PORT must be a valid port number.');
    }

    const auth = password
      ? { user, pass: password }
      : clientId && clientSecret && refreshToken
        ? {
            type: 'OAuth2' as const,
            user,
            clientId,
            clientSecret,
            refreshToken,
          }
        : undefined;

    if (!auth) {
      throw new Error(
        'SMTP credentials are incomplete. Set SMTP_PASSWORD or SMTP_CLIENT_ID, SMTP_CLIENT_SECRET and SMTP_REFRESH_TOKEN.',
      );
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth,
    });
  }

  async sendEmail(to: string, subject: string, text: string, html: string) {
    // Render's free tier blocks SMTP ports (25, 465, 587). When BREVO_API_KEY is
    // set, send over HTTPS (port 443) through Brevo's API instead.
    if (this.configService.get<string>('BREVO_API_KEY')) {
      return this.sendWithBrevo(to, subject, text, html);
    }

    const transporter = this.createTransporter();
    const from =
      this.configService.get<string>('SMTP_FROM') ??
      this.configService.get<string>('SMTP_USER');

    try {
      return await transporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
      });
    } finally {
      transporter.close();
    }
  }

  private async sendWithBrevo(
    to: string,
    subject: string,
    text: string,
    html: string,
  ): Promise<{ messageId: string }> {
    const apiKey = this.configService.get<string>('BREVO_API_KEY');
    const rawSender =
      this.configService.get<string>('BREVO_SENDER') ??
      this.configService.get<string>('SMTP_FROM') ??
      this.configService.get<string>('SMTP_USER') ??
      '';

    // Accepts "Display Name <address@example.com>" or a plain address.
    const match = /^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/.exec(rawSender);
    const senderEmail = (match ? match[2] : rawSender).trim();
    const senderName = (match?.[1] ?? '').trim() || 'Online Job Board';

    if (!senderEmail) {
      throw new Error(
        'Set BREVO_SENDER (or SMTP_FROM) to the sender address verified in Brevo.',
      );
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey as string,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new Error(
        `Brevo email request failed (${response.status}): ${details.slice(0, 300)}`,
      );
    }

    const result = (await response.json().catch(() => ({}))) as {
      messageId?: string;
    };
    return { messageId: result.messageId ?? 'brevo' };
  }

  async sendNotificationEmail(to: string, subject: string, message: string) {
    const info = await this.sendEmail(
      to,
      subject,
      message,
      `
        <div style="font-family: Arial, sans-serif;">
          <h2>${this.escapeHtml(subject)}</h2>
          <p>${this.escapeHtml(message)}</p>
          <p>Thank you for using our Job Board Recruitment Platform.</p>
        </div>
      `,
    );

    this.logger.log(`Email sent. Message ID: ${info.messageId}`);

    return {
      messageId: info.messageId,
    };
  }

  async sendTestEmail(to: string) {
    return this.sendNotificationEmail(
      to,
      'Job Board Test Email',
      'Your email notification system is working successfully!',
    );
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }
}
