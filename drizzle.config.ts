import 'dotenv/config'

import { defineConfig } from 'drizzle-kit'

/**
 * Local Docker by default. `npm run db:migrate:neon` sets DB_TARGET=neon to
 * migrate the hosted database (NEON_DATABASE_URL in .env) instead: only the
 * schema goes there, never local data.
 */
const target = process.env.DB_TARGET === 'neon' ? 'NEON_DATABASE_URL' : 'DATABASE_URL'
const configured = process.env[target]
if (!configured) throw new Error(`${target} is not set in .env`)

/**
 * Migrations go over a direct connection: Neon's pooler ("-pooler" in the
 * host) is for the app's many short queries, not schema changes. The direct
 * host is the same name without "-pooler".
 */
const url = configured.replace('-pooler.', '.')

export default defineConfig({
  schema: './src/server/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  casing: 'snake_case',
  dbCredentials: {
    url,
  },
  strict: true,
  verbose: true,
})
