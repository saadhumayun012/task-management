import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core'

import { users } from './auth'
import { timestamps } from './columns'

/**
 * One row per browser/device that agreed to receive reminders.
 * The endpoint is unique: re-subscribing the same browser updates its keys.
 */
export const pushSubscriptions = pgTable(
  'push_subscription',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    userAgent: text('user_agent'),
    ...timestamps,
  },
  (t) => [index('push_subscription_user_id_idx').on(t.userId)],
)
