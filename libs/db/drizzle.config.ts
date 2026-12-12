import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './libs/db/src/schema/index.ts',
  out: './libs/db/migrations',
  dbCredentials: {
    // Migrations need a direct connection: Neon's pooled URL (PgBouncer, transaction mode) drops session state.
    // `neon env pull` writes the direct one as DATABASE_URL_UNPOOLED; elsewhere DATABASE_URL is already direct.
    url:
      process.env['DATABASE_URL_UNPOOLED'] ||
      process.env['DATABASE_URL'] ||
      'postgres://rejectradar:rejectradar@localhost:5432/rejectradar',
  },
  strict: true,
  verbose: true,
});
