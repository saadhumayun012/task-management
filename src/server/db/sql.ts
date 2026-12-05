import { sql } from 'drizzle-orm'

/**
 * The user's saved IANA timezone as a SQL expression, for converting
 * between wall-clock times and instants inside a query.
 */
export const userTimeZone = (userId: string) =>
  sql`coalesce((select timezone from user_settings where user_id = ${userId}), 'UTC')`
