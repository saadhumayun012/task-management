import type { Priority } from '../types'

/** Display metadata per priority. `none` deliberately has no colour. */
export const PRIORITY_META: Record<Priority, { label: string; iconClass: string }> = {
  none: { label: 'No priority', iconClass: 'text-ink-subtle' },
  low: { label: 'Low', iconClass: 'text-list-blue' },
  medium: { label: 'Medium', iconClass: 'text-list-orange' },
  high: { label: 'High', iconClass: 'text-danger' },
}

/** Highest first, as they appear in menus. */
export const PRIORITY_ORDER: readonly Priority[] = ['high', 'medium', 'low', 'none']
