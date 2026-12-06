import { describe, expect, it } from 'vitest'

import { describeReminder, reminderPresets, sameReminder, suggestReminderTime } from '../reminders'

const context = { morningTime: '09:00', timeFormat: '12h' } as const
const today = '2026-12-05'
// Sat 5 Dec 2026, 14:20 local
const now = new Date(2026, 11, 5, 14, 20)

describe('reminderPresets', () => {
  it('counts from now', () => {
    const presets = reminderPresets({ date: null, time: null }, context, now)
    expect(presets.map((p) => p.label)).toEqual([
      'In 10 min',
      'In 30 min',
      'In 1 hour',
      'In 3 hours',
      'Tomorrow, 9 AM',
    ])
    expect(presets[0]?.reminder).toEqual({ kind: 'at', date: today, time: '14:30' })
    expect(presets[3]?.reminder).toEqual({ kind: 'at', date: today, time: '17:20' })
    expect(presets[4]?.reminder).toEqual({ kind: 'at', date: '2026-12-06', time: '09:00' })
  })

  it('crosses midnight', () => {
    const late = new Date(2026, 11, 5, 23, 40)
    const [, inHalfHour] = reminderPresets({ date: null, time: null }, context, late)
    expect(inHalfHour?.reminder).toEqual({ kind: 'at', date: '2026-12-06', time: '00:10' })
  })

  it('offers "At due time" only while it is ahead', () => {
    const ahead = reminderPresets({ date: today, time: '18:00' }, context, now)
    expect(ahead[0]).toMatchObject({
      label: 'At due time',
      reminder: { kind: 'before', minutes: 0 },
    })
    const passed = reminderPresets({ date: today, time: '14:20' }, context, now)
    expect(passed.some((p) => p.key === 'due')).toBe(false)
    const allDay = reminderPresets({ date: today, time: null }, context, now)
    expect(allDay.some((p) => p.key === 'due')).toBe(false)
  })
})

describe('describeReminder', () => {
  it('reads absolute reminders as day and time', () => {
    expect(
      describeReminder({ kind: 'at', date: '2026-12-06', time: '09:30' }, today, context),
    ).toBe('Tomorrow, 9:30 AM')
  })
  it('keeps older relative reminders readable', () => {
    expect(describeReminder({ kind: 'before', minutes: 0 }, today, context)).toBe('At due time')
    expect(describeReminder({ kind: 'before', minutes: 30 }, today, context)).toBe('30 min before')
    expect(describeReminder({ kind: 'before', minutes: 120 }, today, context)).toBe(
      '2 hours before',
    )
    expect(describeReminder({ kind: 'before', minutes: 1440 }, today, context)).toBe('1 day before')
  })
})

describe('sameReminder', () => {
  it('matches by moment', () => {
    const at = { kind: 'at', date: today, time: '10:00' } as const
    expect(sameReminder({ ...at }, at)).toBe(true)
    expect(sameReminder(null, at)).toBe(false)
    expect(sameReminder({ kind: 'before', minutes: 0 }, at)).toBe(false)
  })
})

describe('suggestReminderTime', () => {
  it('is the next whole hour today, the morning otherwise', () => {
    expect(suggestReminderTime(today, today, '09:00', now)).toBe('15:00')
    expect(suggestReminderTime('2026-12-07', today, '09:00', now)).toBe('09:00')
  })
})
