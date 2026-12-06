import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { sessions } from './auth'

/**
 * Sessions (signed-in devices) with the privacy shield up. Kept on the
 * server, not in a cookie, so it can't be cleared from the browser: clearing
 * cookies signs the device out instead. Signing out removes the row.
 */
export const shieldLocks = pgTable('shield_lock', {
  sessionId: text('session_id')
    .primaryKey()
    .references(() => sessions.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
