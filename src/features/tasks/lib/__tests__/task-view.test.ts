import { describe, expect, it } from 'vitest'

import type { TaskItem } from '../../types'
import { filterTasks, parseTaskView, taskViewHref, toggle } from '../task-view'

const defaults = { layout: 'list', group: 'day' } as const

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

const work = { id: 'w', name: 'Work', color: 'blue' } as const

describe('parseTaskView', () => {
  it('falls back to the defaults', () => {
    expect(parseTaskView({}, defaults)).toEqual({
      layout: 'list',
      group: 'day',
      lists: [],
      priorities: [],
      done: false,
    })
  })
  it('reads the URL and ignores junk', () => {
    expect(
      parseTaskView(
        { view: 'grid', group: 'list', list: 'w,inbox,w', priority: 'high,bogus' },
        defaults,
      ),
    ).toEqual({
      layout: 'grid',
      group: 'list',
      lists: ['w', 'inbox'],
      priorities: ['high'],
      done: false,
    })
    expect(parseTaskView({ view: 'tiles', group: 'year' }, defaults)).toMatchObject(defaults)
  })
})

describe('taskViewHref', () => {
  it('round-trips and leaves out empty filters', () => {
    const view = parseTaskView({ view: 'grid', group: 'week' }, defaults)
    expect(taskViewHref(view)).toBe('/?view=grid&group=week')
    const href = taskViewHref(view, { lists: ['w', 'inbox'], priorities: ['high'] })
    expect(href).toBe('/?view=grid&group=week&list=w,inbox&priority=high')
    const params = Object.fromEntries(new URL(href, 'http://x').searchParams)
    expect(parseTaskView(params, defaults).lists).toEqual(['w', 'inbox'])
  })
  it('keeps the Done filter in the URL', () => {
    const view = parseTaskView({ group: 'priority', status: 'done' }, defaults)
    expect(view).toMatchObject({ group: 'priority', done: true })
    expect(taskViewHref(view)).toBe('/?view=list&group=priority&status=done')
    expect(taskViewHref(view, { done: false })).toBe('/?view=list&group=priority')
  })
})

describe('filterTasks', () => {
  const tasks = [
    task('a', { list: work, priority: 'high' }),
    task('b', { list: work }),
    task('c', { priority: 'high' }),
    task('d'),
  ]
  const ids = (view: Partial<Parameters<typeof filterTasks>[1]>) =>
    filterTasks(tasks, { ...defaults, lists: [], priorities: [], done: false, ...view }).map(
      (t) => t.id,
    )

  it('keeps everything without filters', () => {
    expect(ids({})).toEqual(['a', 'b', 'c', 'd'])
  })
  it('matches any chosen list, Inbox included', () => {
    expect(ids({ lists: ['w'] })).toEqual(['a', 'b'])
    expect(ids({ lists: ['inbox'] })).toEqual(['c', 'd'])
  })
  it('combines list and priority', () => {
    expect(ids({ lists: ['w'], priorities: ['high'] })).toEqual(['a'])
    expect(ids({ priorities: ['high', 'none'] })).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('toggle', () => {
  it('adds and removes', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggle(['a', 'b'], 'a')).toEqual(['b'])
  })
})
