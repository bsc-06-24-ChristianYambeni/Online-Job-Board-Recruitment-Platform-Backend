import { DataSource } from 'typeorm';

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required database environment variable: ${name}`);
  }
  return value;
}

const port = Number(process.env.DB_PORT ?? 5432);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT must be a valid port number.');
}

// PostgreSQL deployment: tables are created by TypeORM synchronize,
// so the old Oracle migrations are no longer used.
export default new DataSource({
  type: 'postgres',
  host: requiredEnvironmentValue('DB_HOST'),
  port,
  database: requiredEnvironmentValue('DB_NAME'),
  username: requiredEnvironmentValue('DB_USERNAME'),
  password: requiredEnvironmentValue('DB_PASSWORD'),
  ssl:
    process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  entities: [],
  migrations: [],
  migrationsRun: false,
  synchronize: false,
});
