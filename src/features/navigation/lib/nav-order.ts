/** Every button in the menu bar, in the default order. */
export const NAV_KEYS = [
  'tasks',
  'search',
  'shield',
  'notifications',
  'trash',
  'settings',
  'new-task',
] as const

export type NavKey = (typeof NAV_KEYS)[number]

/** The user's own order, per device (like the bar's position). */
export const NAV_ORDER_COOKIE = 'nav-order'

/**
 * Reads a saved order like "search,tasks,…". Unknown keys are dropped and
 * missing ones (a button added later) go at the end, so it's always complete.
 */
export function parseNavOrder(value: string | undefined): NavKey[] {
  const saved = (value ?? '')
    .split(',')
    .filter(
      (key, index, all): key is NavKey =>
        NAV_KEYS.includes(key as NavKey) && all.indexOf(key) === index,
    )
  return [...saved, ...NAV_KEYS.filter((key) => !saved.includes(key))]
}
