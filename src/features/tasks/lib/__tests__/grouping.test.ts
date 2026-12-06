import { describe, expect, it } from 'vitest'

import type { TaskItem } from '../../types'
import { groupTasks } from '../grouping'

const task = (id: string, over: Partial<TaskItem> = {}): TaskItem => ({
  id,
  title: id,
  priority: 'none',
  color: null,
  dueDate: null,
  dueTime: null,
  recurrence: null,
  completedAt: null,
  completedOn: null,
  list: null,
  remindAt: null,
  notes: null,
  ...over,
})

// Saturday.
const today = '2026-12-05'

const tasks = [
  task('late', { dueDate: '2026-12-03' }),
  task('today-anytime', { dueDate: today }),
  task('today-9', { dueDate: today, dueTime: '09:00' }),
  task('tomorrow', { dueDate: '2026-12-06' }),
  task('mon', { dueDate: '2026-12-07' }),
  task('jan', { dueDate: '2027-01-04' }),
  task('someday'),
  task('done', { dueDate: today, completedAt: '2026-12-05T08:00:00Z' }),
]

const labels = (mode: 'day' | 'week' | 'month') =>
  groupTasks(tasks, { mode, today }).map((g) => g.label)

describe('groupTasks', () => {
  it('groups by day with Overdue first and Done last', () => {
    expect(labels('day')).toEqual([
      'Overdue',
      'Today',
      'Tomorrow',
      'Monday',
      'Mon 4 Jan 2027',
      'No date',
      'Done today',
    ])
  })

  it('groups by week relative to today', () => {
    expect(labels('week')).toEqual([
      'Overdue',
      'This week',
      'Next week',
      'Week of 4 Jan',
      'No date',
      'Done today',
    ])
  })

  it('groups by month', () => {
    expect(labels('month')).toEqual(['Overdue', 'December', 'January', 'No date', 'Done today'])
  })

  it('puts timed tasks before all-day ones', () => {
    const todayGroup = groupTasks(tasks, { mode: 'day', today }).find((g) => g.label === 'Today')!
    expect(todayGroup.tasks.map((t) => t.id)).toEqual(['today-9', 'today-anytime'])
  })

  it('returns nothing for no tasks', () => {
    expect(groupTasks([], { mode: 'day', today })).toEqual([])
  })
})

describe('groupTasks: none and list', () => {
  const work = { id: 'w', name: 'Work', color: 'blue' } as const
  const home = { id: 'h', name: 'Home', color: 'green' } as const
  const mixed = [
    task('w2', { list: work, dueDate: '2026-12-08' }),
    task('inbox', { dueDate: '2026-12-01' }),
    task('w1', { list: work, dueDate: '2026-12-02' }),
    task('done', { list: work, completedAt: '2026-12-05T08:00:00Z' }),
  ]

  it('none: one headerless stream, soonest first, then done', () => {
    const groups = groupTasks(mixed, { mode: 'none', today })
    expect(groups.map((g) => [g.key, g.label])).toEqual([
      ['all', ''],
      ['done', 'Done today'],
    ])
    expect(groups[0]!.tasks.map((t) => t.id)).toEqual(['inbox', 'w1', 'w2'])
  })

  it('list: Inbox, then lists in order, skipping empty ones', () => {
    const groups = groupTasks(mixed, { mode: 'list', today, lists: [home, work] })
    expect(groups.map((g) => g.label)).toEqual(['Inbox', 'Work', 'Done today'])
    expect(groups[1]).toMatchObject({ color: 'blue' })
    expect(groups[1]!.tasks.map((t) => t.id)).toEqual(['w1', 'w2'])
  })
})

describe('groupTasks: priority', () => {
  it('most urgent first, empty priorities left out, then done today', () => {
    const groups = groupTasks(
      [
        task('n1'),
        task('h1', { priority: 'high', dueDate: '2026-12-09' }),
        task('h2', { priority: 'high', dueDate: '2026-12-06' }),
        task('l1', { priority: 'low' }),
        task('d1', { priority: 'high', completedAt: '2026-12-05T08:00:00Z', completedOn: today }),
      ],
      { mode: 'priority', today },
    )
    expect(groups.map((g) => g.label)).toEqual(['High', 'Low', 'No priority', 'Done today'])
    expect(groups[0]!.tasks.map((t) => t.id)).toEqual(['h2', 'h1'])
  })
})

describe('groupTasks: the Done view', () => {
  const finished = [
    task('this-morning', { completedAt: '2026-12-05T06:00:00Z', completedOn: '2026-12-05' }),
    task('this-evening', { completedAt: '2026-12-05T15:00:00Z', completedOn: '2026-12-05' }),
    task('yesterday', { completedAt: '2026-12-04T10:00:00Z', completedOn: '2026-12-04' }),
    task('wednesday', { completedAt: '2026-12-02T10:00:00Z', completedOn: '2026-12-02' }),
    task('last-month', { completedAt: '2026-11-10T10:00:00Z', completedOn: '2026-11-10' }),
  ]
  const done = (mode: 'day' | 'week' | 'month' | 'none') =>
    groupTasks(finished, { mode, today, done: true })

  it('groups by the day each was completed, newest first', () => {
    const groups = done('day')
    expect(groups.map((g) => g.label)).toEqual(['Today', 'Yesterday', 'Wednesday', 'Tue 10 Nov'])
    expect(groups[0]!.tasks.map((t) => t.id)).toEqual(['this-evening', 'this-morning'])
  })

  it('by week and month, looking back', () => {
    expect(done('week').map((g) => g.label)).toEqual(['This week', 'Week of 9 Nov'])
    expect(done('month').map((g) => g.label)).toEqual(['December', 'November'])
  })

  it('without grouping: one stream, most recent first', () => {
    const [all] = done('none')
    expect(all!.tasks.map((t) => t.id)).toEqual([
      'this-evening',
      'this-morning',
      'yesterday',
      'wednesday',
      'last-month',
    ])
  })
})
