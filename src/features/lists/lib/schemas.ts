import { z } from 'zod'

import { LIST_COLORS } from '@/features/tasks/types'

const name = z.string().trim().min(1, 'A list needs a name').max(40, 'Keep it under 40 characters')

export const createListSchema = z.object({
  id: z.uuid(),
  name,
  color: z.enum(LIST_COLORS),
})

export const updateListSchema = z.object({
  id: z.uuid(),
  patch: z
    .object({ name, color: z.enum(LIST_COLORS) })
    .partial()
    .refine((patch) => Object.keys(patch).length > 0, 'Nothing to update'),
})

export type CreateListInput = z.input<typeof createListSchema>
export type UpdateListInput = z.input<typeof updateListSchema>
