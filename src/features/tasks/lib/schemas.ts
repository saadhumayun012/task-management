import { z } from 'zod'

import { PRIORITIES, TASK_COLORS } from '../types'

const isoDate = z.iso.date()
const wallTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time')
const title = z.string().trim().min(1, 'A task needs a title').max(500)
const notes = z
  .string()
  .max(20_000)
  .transform((value) => (value.trim() === '' ? null : value))
  .nullable()

export const reminderSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('before'),
    minutes: z
      .int()
      .min(0)
      .max(60 * 24 * 30),
  }),
  z.object({ kind: z.literal('at'), date: isoDate, time: wallTime }),
])

export const setReminderSchema = z.object({
  taskId: z.uuid(),
  reminder: reminderSchema.nullable(),
})

export const createTaskSchema = z.object({
  /** Generated on the client so the optimistic row and the saved row share one id. */
  id: z.uuid(),
  title,
  notes: notes.default(null),
  listId: z.uuid().nullable().default(null),
  priority: z.enum(PRIORITIES).default('none'),
  color: z.enum(TASK_COLORS).nullable().default(null),
  dueDate: isoDate.nullable().default(null),
  dueTime: wallTime.nullable().default(null),
  reminder: reminderSchema.nullable().optional(),
})

export type CreateTaskInput = z.input<typeof createTaskSchema>

/** A partial edit: only the keys present are changed. */
export const updateTaskSchema = z.object({
  id: z.uuid(),
  patch: z
    .object({
      title,
      notes,
      listId: z.uuid().nullable(),
      priority: z.enum(PRIORITIES),
      color: z.enum(TASK_COLORS).nullable(),
      dueDate: isoDate.nullable(),
      dueTime: wallTime.nullable(),
    })
    .partial()
    .refine((patch) => Object.keys(patch).length > 0, 'Nothing to update'),
})

export type TaskPatch = z.input<typeof updateTaskSchema>['patch']

export const idSchema = z.uuid()

export const setTaskCompletedSchema = z.object({
  id: z.uuid(),
  completed: z.boolean(),
})

export const addStepSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  title: z.string().trim().min(1).max(500),
})

export const updateStepSchema = z.object({
  id: z.uuid(),
  patch: z
    .object({ title: z.string().trim().min(1).max(500), done: z.boolean() })
    .partial()
    .refine((patch) => Object.keys(patch).length > 0, 'Nothing to update'),
})
