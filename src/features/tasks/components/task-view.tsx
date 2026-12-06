'use client'

import { Check, CircleCheck, LayoutGrid, ListFilter, Rows3, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { startTransition, useOptimistic, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'
import { Popover, PopoverItem, SelectMenu } from '@/shared/ui'

import {
  INBOX,
  NO_FILTERS,
  hasFilters,
  taskViewHref,
  toggle,
  type TaskView,
} from '../lib/task-view'
import type { GroupMode, Priority, TaskLayout } from '../types'
import { ListDot } from './list-dot'
import { TaskGroups } from './task-groups'
import { useTasks } from './tasks-provider'

const GROUP_OPTIONS: { value: GroupMode; label: string }[] = [
  { value: 'none', label: 'No grouping' },
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'list', label: 'List' },
  { value: 'priority', label: 'Priority' },
]

/** Most urgent first. */
const PRIORITY_ORDER: readonly Priority[] = ['high', 'medium', 'low', 'none']

const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No priority',
}

type TaskViewProps = {
  view: TaskView
  /** The page title block, shown left of the layout switch. */
  heading: ReactNode
}

/**
 * The task page: layout, grouping and filters over one set of tasks.
 * Changes show at once (optimistic) and settle into the URL.
 */
export function TaskViewPage({ view: saved, heading }: TaskViewProps) {
  const router = useRouter()
  const [view, setView] = useOptimistic(saved)

  function change(patch: Partial<TaskView>) {
    const next = { ...view, ...patch }
    startTransition(() => {
      setView(next)
      router.replace(taskViewHref(next), { scroll: false })
    })
  }

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col gap-9 transition-[max-width] duration-300 ease-out-soft',
        view.layout === 'grid' ? 'max-w-[1080px]' : 'max-w-[680px]',
      )}
    >
      <div className="flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          {heading}
          <LayoutSwitch value={view.layout} onChange={(layout) => change({ layout })} />
        </header>
        <Toolbar view={view} onChange={change} />
      </div>
      <TaskGroups view={view} />
    </div>
  )
}

const LAYOUTS: { value: TaskLayout; label: string; icon: typeof Rows3 }[] = [
  { value: 'list', label: 'List', icon: Rows3 },
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
]

function LayoutSwitch({
  value,
  onChange,
}: {
  value: TaskLayout
  onChange: (layout: TaskLayout) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Layout"
      data-tour="layout"
      className="flex rounded-full bg-sunken p-[3px]"
    >
      {LAYOUTS.map(({ value: layout, label, icon: Icon }) => (
        <button
          key={layout}
          type="button"
          role="radio"
          aria-checked={value === layout}
          onClick={() => onChange(layout)}
          className={cn(
            'flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-[7px] text-[13px] font-medium transition-[color,background-color,box-shadow] duration-150 [&_svg]:size-3.5',
            value === layout ? 'bg-surface text-ink shadow-lift' : 'text-ink-muted hover:text-ink',
          )}
        >
          <Icon aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

function Toolbar({ view, onChange }: { view: TaskView; onChange: (p: Partial<TaskView>) => void }) {
  const { lists } = useTasks()
  const listName = (id: string) =>
    id === INBOX ? 'Inbox' : (lists.find((l) => l.id === id)?.name ?? null)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div data-tour="organize" className="flex items-center gap-2">
        <SelectMenu
          label="Group by"
          prefix="Group"
          align="start"
          value={view.group}
          onChange={(group) => onChange({ group })}
          options={GROUP_OPTIONS}
        />
        <FilterMenu view={view} onChange={onChange} />
      </div>

      {view.done ? <Chip label="Done" onRemove={() => onChange({ done: false })} /> : null}
      {view.lists.map((id) => {
        const name = listName(id)
        if (!name) return null
        const color = lists.find((l) => l.id === id)?.color
        return (
          <Chip
            key={id}
            label={name}
            dot={color ? <ListDot color={color} /> : null}
            onRemove={() => onChange({ lists: toggle(view.lists, id) })}
          />
        )
      })}
      {view.priorities.map((priority) => (
        <Chip
          key={priority}
          label={PRIORITY_LABELS[priority]}
          onRemove={() => onChange({ priorities: toggle(view.priorities, priority) })}
        />
      ))}
      {view.lists.length + view.priorities.length + (view.done ? 1 : 0) > 1 ? (
        <button
          type="button"
          onClick={() => onChange(NO_FILTERS)}
          className="h-8 cursor-pointer rounded-full px-2.5 text-[13px] text-ink-muted transition-colors hover:text-ink"
        >
          Clear all
        </button>
      ) : null}
    </div>
  )
}

function FilterMenu({
  view,
  onChange,
}: {
  view: TaskView
  onChange: (p: Partial<TaskView>) => void
}) {
  const { lists } = useTasks()
  const count = view.lists.length + view.priorities.length + (view.done ? 1 : 0)
  const listOptions = [{ id: INBOX, name: 'Inbox', color: null }, ...lists]

  return (
    <Popover
      label="Filter"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={count ? `Filter, ${count} active` : 'Filter'}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors [&_svg]:size-3.5',
            count
              ? 'bg-ink text-ink-inverse hover:bg-ink/85 aria-expanded:bg-ink/85'
              : 'bg-sunken text-ink hover:bg-line aria-expanded:bg-line',
          )}
        >
          <ListFilter aria-hidden />
          Filter
          {count ? <span className="tabular-nums opacity-70">{count}</span> : null}
        </button>
      )}
    >
      {/* Stays open: pick several, then click away. */}
      {() => (
        <div className="flex w-56 flex-col">
          <MenuHeading>Status</MenuHeading>
          <PopoverItem selected={view.done} onSelect={() => onChange({ done: !view.done })}>
            <CircleCheck className="size-4 text-ink-muted" aria-hidden />
            Done
            {view.done ? <Check className="ml-auto size-4" aria-hidden /> : null}
          </PopoverItem>
          <div className="my-1 h-px bg-line" />
          <MenuHeading>List</MenuHeading>
          {listOptions.map((list) => {
            const on = view.lists.includes(list.id)
            return (
              <PopoverItem
                key={list.id}
                selected={on}
                onSelect={() => onChange({ lists: toggle(view.lists, list.id) })}
              >
                {list.color ? (
                  <ListDot color={list.color} className="size-2" />
                ) : (
                  <span aria-hidden className="size-2 rounded-full border border-ink-subtle" />
                )}
                {list.name}
                {on ? <Check className="ml-auto size-4" aria-hidden /> : null}
              </PopoverItem>
            )
          })}
          <div className="my-1 h-px bg-line" />
          <MenuHeading>Priority</MenuHeading>
          {PRIORITY_ORDER.map((priority) => {
            const on = view.priorities.includes(priority)
            return (
              <PopoverItem
                key={priority}
                selected={on}
                onSelect={() => onChange({ priorities: toggle(view.priorities, priority) })}
              >
                {PRIORITY_LABELS[priority]}
                {on ? <Check className="ml-auto size-4" aria-hidden /> : null}
              </PopoverItem>
            )
          })}
          {hasFilters(view) ? (
            <>
              <div className="my-1 h-px bg-line" />
              <PopoverItem onSelect={() => onChange(NO_FILTERS)}>
                <span className="text-ink-muted">Clear filters</span>
              </PopoverItem>
            </>
          ) : null}
        </div>
      )}
    </Popover>
  )
}

function MenuHeading({ children }: { children: ReactNode }) {
  return (
    <span className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
      {children}
    </span>
  )
}

function Chip({ label, dot, onRemove }: { label: string; dot?: ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface pr-1 pl-3 text-[13px] text-ink">
      {dot}
      {label}
      <button
        type="button"
        aria-label={`Remove filter: ${label}`}
        onClick={onRemove}
        className="flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-hover hover:text-ink [&_svg]:size-3.5"
      >
        <X aria-hidden />
      </button>
    </span>
  )
}
