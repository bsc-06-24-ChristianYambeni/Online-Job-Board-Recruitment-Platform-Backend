import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Job } from '../../jobs/entities/jobs.entity.js';
import { type UserRole } from '../roles.decorator.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  resumeUrl: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  location: string | null;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  skills: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    select: false,
  })
  password: string;

  // Job Seeker, Employer or Admin
  @Column({
    type: 'varchar',
    length: 20,
    default: 'job_seeker',
  })
  role: UserRole;

  @Column({ type: 'int', default: 0 })
  isEmailVerified: number;

  @OneToMany(() => Job, (job) => job.postedBy)
  jobs: Relation<Job[]>;

  @Column({
    type: 'varchar',
    length: 64,
    nullable: true,
    select: false,
  })
  emailVerificationTokenHash: string | null;

  @Column({
    type: 'timestamp',
    nullable: true,
    select: false,
  })
  emailVerificationTokenExpiresAt: Date | null;

  @Column({
    name: 'PASSWORD_RESET_TOKEN_HASH',
    type: 'varchar',
    length: 64,
    nullable: true,
    select: false,
  })
  passwordResetTokenHash: string | null;

  @Column({
    name: 'PASSWORD_RESET_TOKEN_EXPIRES_AT',
    type: 'timestamp',
    nullable: true,
    select: false,
  })
  passwordResetTokenExpiresAt: Date | null;

  @Column({ name: 'TOKEN_VERSION', type: 'int', default: 0 })
  tokenVersion: number;

  @Column({
    name: 'IS_ACTIVE',
    type: 'int',
    default: 1,
  })
  isActive: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
