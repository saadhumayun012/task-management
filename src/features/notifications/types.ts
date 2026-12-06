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
  /**
   * Recently fired reminders. An open tab rings for fresh ones and lists the
   * rest as missed — each once per device.
   */
  fired: FiredReminder[]
}

export type FiredReminder = {
  id: string
  taskId: string
  title: string
  dueTime: string | null
  listName: string | null
  firedAt: string
}
