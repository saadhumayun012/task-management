'use client'

import { CalendarDays, Clock, Flag, Hash, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'

import { useHotkey } from '@/shared/hooks/use-hotkey'
import { onAppEvent } from '@/shared/lib/app-events'
import { cn } from '@/shared/lib/cn'
import { Kbd } from '@/shared/ui'

import { formatRelativeDate, formatTime } from '../lib/format'
import { parseQuickAdd } from '../lib/parse-quick-add'
import { useTasks } from './tasks-provider'

const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low', none: '' } as const

/**
 * One line to capture a task. Dates, times, #lists and !priority are read
 * as you type and shown underneath, so there is nothing else to fill in.
 */
export function QuickAdd() {
  const { lists, today, addTask, error, dismissError } = useTasks()
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()

  const parsed = useMemo(() => parseQuickAdd(value, { today, lists }), [value, today, lists])

  const focus = () => inputRef.current?.focus()
  useHotkey('q', focus)
  useEffect(() => onAppEvent('compose-task', focus), [])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!parsed.title) return
    addTask({
      title: parsed.title,
      dueDate: parsed.dueDate,
      dueTime: parsed.dueTime,
      listId: parsed.listId,
      priority: parsed.priority,
    })
    setValue('')
  }

  const chips: { key: string; icon: ReactNode; label: string }[] = []
  if (parsed.dueDate)
    chips.push({
      key: 'date',
      icon: <CalendarDays />,
      label: formatRelativeDate(parsed.dueDate, today),
    })
  if (parsed.dueTime)
    chips.push({ key: 'time', icon: <Clock />, label: formatTime(parsed.dueTime) })
  if (parsed.listId)
    chips.push({
      key: 'list',
      icon: <Hash />,
      label: lists.find((l) => l.id === parsed.listId)!.name,
    })
  if (parsed.priority !== 'none')
    chips.push({ key: 'priority', icon: <Flag />, label: PRIORITY_LABEL[parsed.priority] })

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="group/add flex items-center gap-3.5">
        <span
          aria-hidden
          className="size-5 shrink-0 rounded-full border-[1.5px] border-dashed border-line-strong transition-colors group-focus-within/add:border-ink-muted"
        />
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.blur()}
          placeholder="New task…"
          aria-label="New task"
          aria-describedby={hintId}
          autoComplete="off"
          enterKeyHint="done"
          className="h-9 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-subtle"
        />
        <Kbd className="transition-opacity group-focus-within/add:opacity-0 max-md:hidden">Q</Kbd>
      </div>

      <p id={hintId} className="sr-only">
        Type naturally, for example: Pay bill tomorrow 5pm #personal !high
      </p>

      {chips.length > 0 ? (
        <ul aria-label="Understood" className="flex flex-wrap gap-1.5 pl-[34px]">
          {chips.map((chip) => (
            <li
              key={chip.key}
              className="flex h-7 animate-pop-in items-center gap-1.5 rounded-full bg-sunken px-2.5 text-xs text-ink [&_svg]:size-3.5 [&_svg]:text-ink-muted"
            >
              {chip.icon}
              {chip.label}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" className={cn('flex items-center gap-2 pl-[34px] text-[13px] text-danger')}>
          {error}
          <button
            type="button"
            onClick={dismissError}
            aria-label="Dismiss"
            className="cursor-pointer text-ink-muted hover:text-ink"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </p>
      ) : null}
    </form>
  )
}
