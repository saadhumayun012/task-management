export const SNOOZE_OPTIONS = [
  { key: '10m', label: '10 minutes' },
  { key: '1h', label: '1 hour' },
  { key: 'tomorrow', label: 'Tomorrow, 9 AM' },
] as const

export type SnoozeKey = (typeof SNOOZE_OPTIONS)[number]['key']

export const SNOOZE_KEYS = SNOOZE_OPTIONS.map((option) => option.key) as [SnoozeKey, ...SnoozeKey[]]
