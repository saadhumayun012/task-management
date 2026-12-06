'use client'

import { AlarmClock, BellOff, X } from 'lucide-react'
import Link from 'next/link'
import { startTransition, useOptimistic } from 'react'

import { routes } from '@/config/routes'
import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { CheckCircle } from '@/features/tasks/components/check-circle'
import { ListDot } from '@/features/tasks/components/list-dot'
import { formatRelativeDate, formatTime } from '@/features/tasks/lib/format'
import { setTaskCompleted } from '@/features/tasks/server/actions'
import type { ActionResult } from '@/shared/lib/action-result'
import { toast } from '@/shared/lib/toast'
import { IconButton, Popover, PopoverItem, useCloseRoute } from '@/shared/ui'

import { SNOOZE_OPTIONS, type SnoozeKey } from '../lib/snooze'
import { dismissAllNotifications, dismissNotification, snoozeNotification } from '../server/actions'
import type { InboxItem } from '../types'

type NotificationsPanelProps = {
  items: InboxItem[]
  today: string
}

type Removal = { id: string } | 'all'

/** Reminders that went off. Each one leaves when you act on it: done, snoozed or cleared. */
export function NotificationsPanel({ items, today }: NotificationsPanelProps) {
  const close = useCloseRoute()
  const [visible, remove] = useOptimistic(items, (current, removal: Removal) =>
    removal === 'all' ? [] : current.filter((item) => item.id !== removal.id),
  )

  function act(removal: Removal, run: () => Promise<ActionResult>, message?: string) {
    startTransition(async () => {
      remove(removal)
      const result = await run()
      if (!result.ok) toast({ message: result.error, tone: 'danger' })
      else if (message) toast({ message })
    })
  }

  return (
    <section aria-labelledby="notifications-title" className="flex flex-col">
      <header className="flex items-center justify-between px-7 pt-6 pb-4 max-sm:px-5">
        <h2 id="notifications-title" className="text-lg font-semibold tracking-[-0.01em]">
          Notifications
        </h2>
        <IconButton label="Close" onClick={close} className="-mr-2">
          <X aria-hidden />
        </IconButton>
      </header>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-7 pt-10 pb-14 text-center">
          <BellOff className="size-5 text-ink-subtle" aria-hidden />
          <p className="text-sm text-ink-muted">You’re all caught up.</p>
        </div>
      ) : (
        <ul className="flex flex-col px-5 pb-2 max-sm:px-3">
          {visible.map((item) => (
            <NotificationRow
              key={item.id}
              item={item}
              today={today}
              onComplete={() =>
                act(
                  { id: item.id },
                  () => setTaskCompleted({ id: item.taskId, completed: true }),
                  'Done',
                )
              }
              onSnooze={(until, label) =>
                act(
                  { id: item.id },
                  () => snoozeNotification({ id: item.id, until }),
                  `Snoozed · ${label}`,
                )
              }
              onDismiss={() => act({ id: item.id }, () => dismissNotification(item.id))}
            />
          ))}
        </ul>
      )}

      {visible.length > 1 ? (
        <footer className="flex justify-end border-t border-line/70 px-4 py-2.5">
          <button
            type="button"
            onClick={() => act('all', dismissAllNotifications)}
            className="h-8 cursor-pointer rounded-lg px-3 text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            Clear all
          </button>
        </footer>
      ) : null}
    </section>
  )
}

type NotificationRowProps = {
  item: InboxItem
  today: string
  onComplete: () => void
  onSnooze: (until: SnoozeKey, label: string) => void
  onDismiss: () => void
}

function NotificationRow({ item, today, onComplete, onSnooze, onDismiss }: NotificationRowProps) {
  const { timeFormat, morningTime } = usePreferences()
  const when = `${formatRelativeDate(item.firedDate, today)}, ${formatTime(item.firedTime, timeFormat)}`
  const snoozeLabel = (key: SnoozeKey, label: string) =>
    key === 'tomorrow' ? `Tomorrow, ${formatTime(morningTime, timeFormat)}` : label

  return (
    <li className="group/note flex items-start gap-3.5 rounded-xl px-2 py-2.5 transition-colors hover:bg-hover/70">
      <span className="pt-px">
        <CheckCircle checked={false} label={`Complete “${item.title}”`} onToggle={onComplete} />
      </span>

      <Link
        href={routes.task(item.taskId)}
        scroll={false}
        className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-sm outline-none focus-visible:outline-2"
      >
        <span className="truncate text-[15px] text-ink">{item.title}</span>
        <span className="flex items-center gap-1.5 text-[12.5px] text-ink-muted">
          {item.list ? <ListDot color={item.list.color} /> : null}
          {[item.list?.name, when].filter(Boolean).join(' · ')}
        </span>
      </Link>

      {/* Always visible on touch; on hover elsewhere. */}
      <div className="flex items-center transition-opacity sm:opacity-0 sm:group-focus-within/note:opacity-100 sm:group-hover/note:opacity-100">
        <Popover
          label="Snooze"
          align="end"
          trigger={(props) => (
            <IconButton {...props} label="Snooze" className="size-8 [&_svg]:size-4">
              <AlarmClock aria-hidden />
            </IconButton>
          )}
        >
          {(close) => (
            <div className="flex w-44 flex-col">
              {SNOOZE_OPTIONS.map((option) => {
                const label = snoozeLabel(option.key, option.label)
                return (
                  <PopoverItem
                    key={option.key}
                    onSelect={() => {
                      close()
                      onSnooze(option.key, label)
                    }}
                  >
                    {label}
                  </PopoverItem>
                )
              })}
            </div>
          )}
        </Popover>
        <IconButton label="Clear" onClick={onDismiss} className="size-8 [&_svg]:size-4">
          <X aria-hidden />
        </IconButton>
      </div>
    </li>
  )
}
