import { describe, expect, it } from 'vitest'

import { describeReminder, reminderPresets, suggestReminderTime } from '../reminders'

const today = '2026-12-05'

describe('describeReminder', () => {
  it('uses preset labels for relative reminders', () => {
    expect(describeReminder({ kind: 'before', minutes: 30 }, today, '15:00')).toBe('30 min before')
    expect(describeReminder({ kind: 'before', minutes: 0 }, today, null)).toBe('On the day, 9 AM')
  })

  it('falls back to a readable offset', () => {
    expect(describeReminder({ kind: 'before', minutes: 120 }, today, '15:00')).toBe(
      '2 hours before',
    )
    expect(describeReminder({ kind: 'before', minutes: 2880 }, today, '15:00')).toBe(
      '2 days before',
    )
  })

  it('shows fixed reminders as a relative day and time', () => {
    expect(describeReminder({ kind: 'at', date: '2026-12-06', time: '09:30' }, today, null)).toBe(
      'Tomorrow, 9:30 AM',
    )
  })
})

describe('reminderPresets', () => {
  it('offers minute-level presets only when the task has a time', () => {
    expect(reminderPresets('10:00').length).toBeGreaterThan(reminderPresets(null).length)
  })
})

describe('suggestReminderTime', () => {
  it('suggests the next hour today and 9 AM on other days', () => {
    expect(suggestReminderTime(today, today, new Date(2026, 11, 5, 14, 20))).toBe('15:00')
    expect(suggestReminderTime('2026-12-08', today)).toBe('09:00')
  })
})
