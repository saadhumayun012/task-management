import { z } from 'zod'

import { PRIORITIES } from '../types'

const isoDate = z.iso.date()
const wallTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time')

export const createTaskSchema = z.object({
  /** Generated on the client so the optimistic row and the saved row share one id. */
  id: z.uuid(),
  title: z.string().trim().min(1, 'A task needs a title').max(500),
  listId: z.uuid().nullable().default(null),
  priority: z.enum(PRIORITIES).default('none'),
  dueDate: isoDate.nullable().default(null),
  dueTime: wallTime.nullable().default(null),
})

export type CreateTaskInput = z.input<typeof createTaskSchema>

export const setTaskCompletedSchema = z.object({
  id: z.uuid(),
  completed: z.boolean(),
})
