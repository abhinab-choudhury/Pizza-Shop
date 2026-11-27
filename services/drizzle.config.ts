import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile('../.env');
} catch {
  // In CI the connection URL is injected as an environment variable.
}

const connectionString =
  process.env.CATALOG_POSTGRES_URL ??
  process.env.CATALOG_DATABASE_URL ??
  process.env.POSTGRES_URL;

if (!connectionString) {
  throw new Error('Set CATALOG_POSTGRES_URL before running Drizzle commands');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './catalog/src/infrastructure/database/schema.ts',
  out: './catalog/drizzle',
  dbCredentials: { url: connectionString },
  strict: true,
  verbose: true,
});
