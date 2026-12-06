import { sql } from 'drizzle-orm'
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

import { users } from './auth'
import { timestamps } from './columns'

/* ───────────────────────── Enums ───────────────────────── */

export const priorityEnum = pgEnum('priority', ['none', 'low', 'medium', 'high'])

/** Colour *tokens*, not hex values — the palette lives in the design system. */
export const listColorEnum = pgEnum('list_color', [
  'gray',
  'blue',
  'green',
  'orange',
  'purple',
  'pink',
  'teal',
])

/** Soft card backgrounds a task can wear. Tokens again — see `[data-card]` in globals.css. */
export const taskColorEnum = pgEnum('task_color', [
  'rose',
  'peach',
  'sand',
  'mint',
  'sky',
  'lavender',
])

export const timeFormatEnum = pgEnum('time_format', ['12h', '24h'])

export const groupByEnum = pgEnum('group_by', ['day', 'week', 'month', 'none', 'list', 'priority'])

export const taskLayoutEnum = pgEnum('task_layout', ['list', 'grid'])

/* ───────────────────────── Lists ───────────────────────── */

export const lists = pgTable(
  'list',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: listColorEnum('color').notNull().default('gray'),
    /** Fractional index: reordering touches one row, never the whole list. */
    position: doublePrecision('position').notNull().default(0),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('list_user_id_idx').on(t.userId),
    uniqueIndex('list_user_name_unique').on(t.userId, sql`lower(${t.name})`),
  ],
)

/* ───────────────────────── Tasks ───────────────────────── */

export const tasks = pgTable(
  'task',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** `null` means the task lives in the Inbox. */
    listId: uuid('list_id').references(() => lists.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    notes: text('notes'),
    priority: priorityEnum('priority').notNull().default('none'),
    /** Card background in lists. Null = plain. */
    color: taskColorEnum('color'),
    /**
     * Date and time are stored apart on purpose: an all-day task has no
     * time, and a plain `date` never shifts when the user's timezone does.
     */
    dueDate: date('due_date', { mode: 'string' }),
    dueTime: time('due_time'),
    /** RFC 5545 RRULE, e.g. `FREQ=MONTHLY;BYMONTHDAY=5`. */
    recurrence: text('recurrence'),
    /** How many times the due date was pushed later — powers gentle nudges. */
    postponedCount: integer('postponed_count').notNull().default(0),
    position: doublePrecision('position').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    /** Soft delete: enables Undo and a Trash view. */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('task_user_open_idx')
      .on(t.userId, t.dueDate)
      .where(sql`${t.completedAt} is null and ${t.deletedAt} is null`),
    index('task_list_id_idx').on(t.listId),
    // Search: "title contains …" (ilike '%word%') stays on an index (pg_trgm).
    index('task_title_trgm_idx').using('gin', t.title.op('gin_trgm_ops')),
  ],
)

/* ───────────────────────── Reminders ───────────────────────── */

export const reminders = pgTable(
  'reminder',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    /** Absolute moment to fire; relative reminders are resolved on save. */
    remindAt: timestamp('remind_at', { withTimezone: true }).notNull(),
    /** Kept so "30 min before" follows the task when its due time moves. */
    offsetMinutes: integer('offset_minutes'),
    /** Cleared from the notifications inbox. */
    dismissedAt: timestamp('dismissed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('reminder_live_idx')
      .on(t.remindAt)
      .where(sql`${t.dismissedAt} is null`),
    index('reminder_task_id_idx').on(t.taskId),
  ],
)

/* ───────────────────────── Preferences ───────────────────────── */

/**
 * Account-wide preferences. Device-specific choices (e.g. where the
 * navigation sits) are kept in a cookie instead, so a phone and a desktop
 * can differ.
 */
export const userSettings = pgTable('user_settings', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  timezone: text('timezone').notNull().default('UTC'),
  /** 0 = Sunday … 6 = Saturday */
  weekStartsOn: integer('week_starts_on').notNull().default(1),
  groupBy: groupByEnum('group_by').notNull().default('day'),
  /** How the task page opens: rows or cards. */
  defaultLayout: taskLayoutEnum('default_layout').notNull().default('list'),
  timeFormat: timeFormatEnum('time_format').notNull().default('12h'),
  /** Where new tasks go when no list is chosen. Null = Inbox. */
  defaultListId: uuid('default_list_id').references(() => lists.id, { onDelete: 'set null' }),
  /** Completed tasks move to Trash after this many days. Null = keep forever. */
  autoDeleteDays: integer('auto_delete_days'),
  /** Deleted tasks are removed for good after this many days in Trash. */
  trashRetentionDays: integer('trash_retention_days').notNull().default(15),
  /** When all-day tasks remind you, and when "tomorrow morning" snoozes end. */
  morningTime: time('morning_time').notNull().default('09:00'),
  /** Task details hidden from rows and cards (see TASK_DETAILS). */
  hiddenTaskDetails: text('hidden_task_details')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** The shield's PIN, hashed. Null = the shield opens with a click. */
  shieldPinHash: text('shield_pin_hash'),
  /** "Forgot PIN" removed it: Settings asks whether to set a new one. */
  shieldPinReset: boolean('shield_pin_reset').notNull().default(false),
  /** Wrong PINs in a row; too many and the next try waits until shieldRetryAt. */
  shieldFailedTries: integer('shield_failed_tries').notNull().default(0),
  shieldRetryAt: timestamp('shield_retry_at', { withTimezone: true }),
  /** The welcome tour ran (finished or closed). Settings can start it again. */
  tourSeen: boolean('tour_seen').notNull().default(false),
  ...timestamps,
})
