import { describe, expect, it } from 'vitest'

import { parseQuickAdd } from '../parse-quick-add'

// 2026-12-05 is a Saturday.
const ctx = {
  today: '2026-12-05',
  lists: [
    { id: 'work', name: 'Office Work' },
    { id: 'me', name: 'Personal' },
  ],
}

describe('parseQuickAdd', () => {
  it('keeps plain text untouched', () => {
    const r = parseQuickAdd('Buy a new mouse', ctx)
    expect(r).toMatchObject({
      title: 'Buy a new mouse',
      dueDate: null,
      dueTime: null,
      listId: null,
    })
    expect(r.tokens).toEqual([])
  })

  it('reads date, time, list and priority together', () => {
    const r = parseQuickAdd('Pay electricity bill sunday 5pm #personal !high', ctx)
    expect(r).toMatchObject({
      title: 'Pay electricity bill',
      dueDate: '2026-12-06',
      dueTime: '17:00',
      listId: 'me',
      priority: 'high',
    })
  })

  it('understands today / tomorrow', () => {
    expect(parseQuickAdd('Call bank today', ctx).dueDate).toBe('2026-12-05')
    expect(parseQuickAdd('Call bank tomorrow', ctx).dueDate).toBe('2026-12-06')
  })

  it('does not mistake words that only look like dates', () => {
    const r = parseQuickAdd('Call mom about the monday plan', ctx)
    expect(r.title).toBe('Call mom about the plan')
    expect(r.dueDate).toBe('2026-12-07')
  })

  it('resolves weekdays to the next occurrence, and "next" skips today', () => {
    expect(parseQuickAdd('Report sat', ctx).dueDate).toBe('2026-12-05')
    expect(parseQuickAdd('Report next sat', ctx).dueDate).toBe('2026-12-12')
  })

  it('rolls a past day-month into next year', () => {
    expect(parseQuickAdd('Renew licence 3 jan', ctx).dueDate).toBe('2027-01-03')
    expect(parseQuickAdd('Party dec 25', ctx).dueDate).toBe('2026-12-25')
  })

  it('rejects impossible dates instead of guessing', () => {
    const r = parseQuickAdd('Something 31 feb', ctx)
    expect(r.dueDate).toBeNull()
    expect(r.title).toBe('Something 31 feb')
  })

  it('handles 12am / 12pm and 24h clock', () => {
    expect(parseQuickAdd('x 12am', ctx).dueTime).toBe('00:00')
    expect(parseQuickAdd('x 12pm', ctx).dueTime).toBe('12:00')
    expect(parseQuickAdd('x at 15:30', ctx).dueTime).toBe('15:30')
  })

  it('treats a time alone as today', () => {
    expect(parseQuickAdd('Standup 9:30am', ctx)).toMatchObject({
      dueDate: '2026-12-05',
      dueTime: '09:30',
    })
  })

  it('matches lists by prefix, and leaves unknown tags in the title', () => {
    expect(parseQuickAdd('Slides #office', ctx).listId).toBe('work')
    const r = parseQuickAdd('Slides #unknown', ctx)
    expect(r.listId).toBeNull()
    expect(r.title).toBe('Slides #unknown')
  })

  it('handles relative offsets', () => {
    expect(parseQuickAdd('Follow up in 3 days', ctx).dueDate).toBe('2026-12-08')
    expect(parseQuickAdd('Review in 2 weeks', ctx).dueDate).toBe('2026-12-19')
    expect(parseQuickAdd('Plan next week', ctx).dueDate).toBe('2026-12-07')
  })
})
