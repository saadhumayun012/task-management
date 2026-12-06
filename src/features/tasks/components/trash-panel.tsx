'use client'

import { formatDistanceToNowStrict } from 'date-fns'
import { RotateCcw, Search, Trash2, X } from 'lucide-react'
import { startTransition, useEffect, useOptimistic, useState, type ReactNode } from 'react'

import type { ActionResult } from '@/shared/lib/action-result'
import { toast } from '@/shared/lib/toast'
import { IconButton, useCloseRoute } from '@/shared/ui'

import { deleteTaskForever, emptyTrash, restoreTask } from '../server/actions'
import type { TrashItem } from '../server/trash'
import type { ListColor } from '../types'
import { ListDot } from './list-dot'

type TrashPanelProps = { items: TrashItem[]; retentionDays: number }

/** Deleted tasks wait here: bring them back, or remove them for good. */
export function TrashPanel({ items, retentionDays }: TrashPanelProps) {
  const close = useCloseRoute()
  const [visible, remove] = useOptimistic(items, (current, id: string | 'all') =>
    id === 'all' ? [] : current.filter((item) => item.id !== id),
  )
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = words.length
    ? visible.filter((item) => words.every((word) => item.title.toLowerCase().includes(word)))
    : visible

  function act(id: string | 'all', run: () => Promise<ActionResult>, message: string) {
    startTransition(async () => {
      remove(id)
      const result = await run()
      toast(result.ok ? { message } : { message: result.error, tone: 'danger' })
    })
  }

  return (
    <section aria-labelledby="trash-title" className="flex flex-col">
      <header className="flex items-start justify-between px-7 pt-6 pb-4 max-sm:px-5">
        <div className="flex flex-col gap-0.5">
          <h2 id="trash-title" className="text-lg font-semibold tracking-[-0.01em]">
            Trash
          </h2>
          <p className="text-xs text-ink-muted">Removed for good after {retentionDays} days</p>
        </div>
        <IconButton label="Close" onClick={close} className="-mt-1 -mr-2">
          <X aria-hidden />
        </IconButton>
      </header>

      {visible.length > 0 ? (
        <div className="px-5 pb-2 max-sm:px-3">
          <label className="flex h-9 items-center gap-2 rounded-full bg-sunken px-3 focus-within:ring-[1.5px] focus-within:ring-ink">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden />
            <input
              type="search"
              aria-label="Search Trash"
              placeholder="Search Trash"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-subtle sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="-mr-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-line hover:text-ink"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : null}
          </label>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-7 pt-8 pb-14 text-center">
          <Trash2 className="size-5 text-ink-subtle" aria-hidden />
          <p className="text-sm text-ink-muted">Trash is empty.</p>
        </div>
      ) : matches.length === 0 ? (
        <p className="px-7 pt-8 pb-14 text-center text-sm text-ink-muted">
          Nothing in Trash matches.
        </p>
      ) : (
        <ul className="flex flex-col px-5 pb-2 max-sm:px-3">
          {matches.map((item) => (
            <TrashRow
              key={item.id}
              item={item}
              onRestore={() => act(item.id, () => restoreTask(item.id), 'Restored')}
              onDelete={() => act(item.id, () => deleteTaskForever(item.id), 'Deleted permanently')}
            />
          ))}
        </ul>
      )}

      {/* Hidden while searching: it empties everything, not just what's shown. */}
      {visible.length > 0 && words.length === 0 ? (
        <footer className="flex justify-end border-t border-line/70 px-4 py-2.5">
          <ConfirmButton
            label="Empty trash"
            confirmLabel={`Delete ${visible.length} forever`}
            onConfirm={() => act('all', emptyTrash, 'Trash emptied')}
          />
        </footer>
      ) : null}
    </section>
  )
}

type TrashRowProps = { item: TrashItem; onRestore: () => void; onDelete: () => void }

function TrashRow({ item, onRestore, onDelete }: TrashRowProps) {
  return (
    <li className="group/trash flex items-center gap-3.5 rounded-xl px-2 py-2.5 transition-colors hover:bg-hover/70">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] text-ink-muted line-through decoration-ink-subtle/50">
          {item.title}
        </span>
        <span className="flex items-center gap-1.5 text-[12.5px] text-ink-subtle">
          {item.list ? <ListDot color={item.list.color as ListColor} /> : null}
          {[item.list?.name, `Deleted ${formatDistanceToNowStrict(new Date(item.deletedAt))} ago`]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      <button
        type="button"
        onClick={onRestore}
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink transition-colors hover:bg-line/70 [&_svg]:size-3.5"
      >
        <RotateCcw aria-hidden />
        Restore
      </button>
      <ConfirmButton
        label={<Trash2 className="size-4" aria-label={`Delete “${item.title}” forever`} />}
        confirmLabel="Delete forever"
        onConfirm={onDelete}
        iconOnly
      />
    </li>
  )
}

type ConfirmButtonProps = {
  label: ReactNode
  confirmLabel: string
  onConfirm: () => void
  iconOnly?: boolean
}

/** Destructive and permanent, so it asks once more. The ask expires on its own. */
function ConfirmButton({ label, confirmLabel, onConfirm, iconOnly }: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(timer)
  }, [armed])

  if (armed) {
    return (
      <button
        type="button"
        onClick={onConfirm}
        className="h-8 animate-fade-in cursor-pointer rounded-full bg-danger/10 px-3 text-[13px] font-medium whitespace-nowrap text-danger"
      >
        {confirmLabel}
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={() => setArmed(true)}
      title={iconOnly ? 'Delete forever' : undefined}
      className={
        iconOnly
          ? 'flex size-8 cursor-pointer items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-danger/10 hover:text-danger'
          : 'h-8 cursor-pointer rounded-lg px-3 text-[13px] text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger'
      }
    >
      {label}
    </button>
  )
}
