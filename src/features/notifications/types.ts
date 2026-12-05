import type { ListSummary } from '@/features/tasks/types'

/** A reminder that has gone off and is waiting in the inbox. */
export type InboxItem = {
  id: string
  taskId: string
  title: string
  list: ListSummary | null
  /** When it went off, in the user's wall time. */
  firedDate: string
  firedTime: string
}

/** The small summary every page carries: drives the bell dot and live updates. */
export type ReminderPulse = {
  unread: number
  /** The next reminder still to go off — the client refreshes right then. */
  nextAt: string | null
  latest: { id: string; taskId: string; title: string } | null
}

export type PushPayload = {
  title: string
  body: string
  url: string
  tag: string
}
