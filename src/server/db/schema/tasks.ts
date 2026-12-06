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

export const groupByEnum = pgEnum('group_by', ['day', 'week', 'month'])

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
  ],
)

export const taskSteps = pgTable(
  'task_step',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    done: boolean('done').notNull().default(false),
    position: doublePrecision('position').notNull().default(0),
    ...timestamps,
  },
  (t) => [index('task_step_task_id_idx').on(t.taskId)],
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
  timeFormat: timeFormatEnum('time_format').notNull().default('12h'),
  /** Where new tasks go when no list is chosen. Null = Inbox. */
  defaultListId: uuid('default_list_id').references(() => lists.id, { onDelete: 'set null' }),
  /** Completed tasks move to Trash after this many days. Null = keep forever. */
  autoDeleteDays: integer('auto_delete_days'),
  /** When all-day tasks remind you, and when "tomorrow morning" snoozes end. */
  morningTime: time('morning_time').notNull().default('09:00'),
  ...timestamps,
})
