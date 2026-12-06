'use client'

import { Plus, Trash2 } from 'lucide-react'
import { startTransition, useEffect, useOptimistic, useState } from 'react'

import { ListDot } from '@/features/tasks/components/list-dot'
import { LIST_COLORS, type ListColor } from '@/features/tasks/types'
import type { ActionResult } from '@/shared/lib/action-result'
import { cn } from '@/shared/lib/cn'
import { newId } from '@/shared/lib/id'
import { toast } from '@/shared/lib/toast'
import { IconButton, Popover } from '@/shared/ui'

import type { ListWithCount } from '../server/queries'
import { createList, deleteList, updateList } from '../server/actions'

type Change =
  | { type: 'add'; list: ListWithCount }
  | { type: 'update'; id: string; patch: Partial<Pick<ListWithCount, 'name' | 'color'>> }
  | { type: 'remove'; id: string }

function reduce(lists: ListWithCount[], change: Change) {
  switch (change.type) {
    case 'add':
      return [...lists, change.list]
    case 'update':
      return lists.map((l) => (l.id === change.id ? { ...l, ...change.patch } : l))
    case 'remove':
      return lists.filter((l) => l.id !== change.id)
  }
}

/** Create, rename, recolor and delete lists — all inline, all saved as you go. */
export function ListManager({ lists }: { lists: ListWithCount[] }) {
  const [visible, apply] = useOptimistic(lists, reduce)

  function run(change: Change, action: () => Promise<ActionResult>) {
    startTransition(async () => {
      apply(change)
      const result = await action()
      if (!result.ok) toast({ message: result.error, tone: 'danger' })
    })
  }

  function add(name: string) {
    // Cycle through colours so new lists are easy to tell apart.
    const used = new Set(visible.map((l) => l.color))
    const color = LIST_COLORS.find((c) => c !== 'gray' && !used.has(c)) ?? 'gray'
    const list = { id: newId(), name, color, openTasks: 0 }
    run({ type: 'add', list }, () => createList(list))
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 px-1 pb-1.5">
        <span aria-hidden className="size-6 shrink-0" />
        <span className="flex-1 text-[13px] text-ink-muted">Inbox</span>
        <span className="text-xs text-ink-subtle">Tasks without a list</span>
      </div>

      <ul className="flex flex-col">
        {visible.map((list) => (
          <ListRow
            key={list.id}
            list={list}
            onRename={(name) =>
              run({ type: 'update', id: list.id, patch: { name } }, () =>
                updateList({ id: list.id, patch: { name } }),
              )
            }
            onRecolor={(color) =>
              run({ type: 'update', id: list.id, patch: { color } }, () =>
                updateList({ id: list.id, patch: { color } }),
              )
            }
            onDelete={() => run({ type: 'remove', id: list.id }, () => deleteList(list.id))}
          />
        ))}
      </ul>

      <NewListInput onCreate={add} />
    </div>
  )
}

type ListRowProps = {
  list: ListWithCount
  onRename: (name: string) => void
  onRecolor: (color: ListColor) => void
  onDelete: () => void
}

function ListRow({ list, onRename, onRecolor, onDelete }: ListRowProps) {
  const [name, setName] = useState(list.name)
  const [confirming, setConfirming] = useState(false)

  // Keep the field in step if the server corrected the name (e.g. a duplicate was refused).
  const [syncedName, setSyncedName] = useState(list.name)
  if (syncedName !== list.name) {
    setSyncedName(list.name)
    setName(list.name)
  }

  // A delete needs a second click; the ask quietly expires.
  useEffect(() => {
    if (!confirming) return
    const timer = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(timer)
  }, [confirming])

  function commit() {
    const next = name.trim()
    if (!next) return setName(list.name)
    if (next !== list.name) onRename(next)
  }

  return (
    <li className="group/list -mx-1 flex items-center gap-3 rounded-xl px-1 py-1 transition-colors hover:bg-hover/70">
      <Popover
        label={`Colour of ${list.name}`}
        trigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label={`Change colour of ${list.name}`}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-line"
          >
            <ListDot color={list.color} className="size-2.5" />
          </button>
        )}
      >
        {(close) => (
          <div role="radiogroup" aria-label="Colour" className="flex gap-1 p-0.5">
            {LIST_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                role="radio"
                aria-checked={color === list.color}
                aria-label={color}
                onClick={() => {
                  onRecolor(color)
                  close()
                }}
                className={cn(
                  'flex size-7 cursor-pointer items-center justify-center rounded-full ring-ink transition-shadow hover:bg-hover',
                  color === list.color && 'ring-[1.5px]',
                )}
              >
                <ListDot color={color} className="size-3" />
              </button>
            ))}
          </div>
        )}
      </Popover>

      <input
        value={name}
        aria-label="List name"
        maxLength={40}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'Escape') {
            // Undo the rename only; the Settings modal stays open.
            event.preventDefault()
            event.stopPropagation()
            setName(list.name)
          }
        }}
        className="h-8 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
      />

      <span className="text-xs text-ink-subtle tabular-nums" title="Open tasks">
        {list.openTasks > 0 ? list.openTasks : ''}
      </span>

      {confirming ? (
        <button
          type="button"
          onClick={onDelete}
          className="h-8 cursor-pointer rounded-full bg-danger/10 px-3 text-[13px] font-medium text-danger"
        >
          {list.openTasks > 0 ? 'Delete · tasks go to Inbox' : 'Delete'}
        </button>
      ) : (
        <IconButton
          label={`Delete ${list.name}`}
          onClick={() => setConfirming(true)}
          className="size-8 opacity-0 transition-opacity group-hover/list:opacity-100 hover:text-danger focus-visible:opacity-100 max-sm:opacity-100 [&_svg]:size-4"
        >
          <Trash2 aria-hidden />
        </IconButton>
      )}
    </li>
  )
}

function NewListInput({ onCreate }: { onCreate: (name: string) => void }) {
  const [draft, setDraft] = useState('')

  function submit() {
    const name = draft.trim()
    if (!name) return
    onCreate(name)
    setDraft('')
  }

  return (
    <div className="flex items-center gap-3 px-1 py-1">
      <span className="flex size-6 shrink-0 items-center justify-center text-ink-subtle">
        <Plus className="size-4" aria-hidden />
      </span>
      <input
        value={draft}
        maxLength={40}
        placeholder="New list"
        aria-label="New list"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            submit()
          }
        }}
        className="h-8 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle"
      />
    </div>
  )
}
