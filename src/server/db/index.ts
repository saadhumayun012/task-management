import 'server-only'

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import { env } from '@/config/env'

import * as schema from './schema'

/**
 * Reuse one connection pool across hot reloads in development;
 * otherwise every file save would open a fresh pool.
 */
const globalForDb = globalThis as unknown as { sql?: postgres.Sql }

/**
 * Hosted Postgres (Neon) hands out connections through a pooler
 * ("-pooler" in the host), which can't keep prepared statements between
 * queries. Serverless also runs many small copies of the app, so each
 * keeps only a few connections; the pooler shares them out.
 */
const pooled = new URL(env.DATABASE_URL).hostname.includes('-pooler')

const sql =
  globalForDb.sql ??
  postgres(env.DATABASE_URL, {
    max: pooled ? 3 : 10,
    prepare: !pooled,
  })

if (env.NODE_ENV !== 'production') globalForDb.sql = sql

export const db = drizzle(sql, { schema, casing: 'snake_case' })

export type Database = typeof db
