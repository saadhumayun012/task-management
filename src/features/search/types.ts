import type { IsoDate, ListSummary, Priority, WallTime } from '@/features/tasks/types'

export type SearchStatus = 'open' | 'done' | 'trash'

export type SearchResult = {
  id: string
  title: string
  priority: Priority
  dueDate: IsoDate | null
  dueTime: WallTime | null
  status: SearchStatus
  /** The next reminder, in the user's wall time. */
  remindAt: { date: IsoDate; time: WallTime } | null
  list: ListSummary | null
}

export type SearchResponse = { results: SearchResult[]; today: IsoDate; tookMs: number }
