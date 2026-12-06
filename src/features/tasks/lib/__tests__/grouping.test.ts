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
  list: null,
  stepsDone: 0,
  stepsTotal: 0,
  hasReminder: false,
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
