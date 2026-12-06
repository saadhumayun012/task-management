'use client'

import { BellRing, Check, X } from 'lucide-react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { formatTime } from '@/features/tasks/lib/format'
import { TopLayer } from '@/shared/ui'

import type { FiredReminder } from '../types'

type AlarmStackProps = {
  alarms: FiredReminder[]
  onOpen: (alarm: FiredReminder) => void
  onSnooze: (alarm: FiredReminder) => void
  onDone: (alarm: FiredReminder) => void
  onStop: (alarm: FiredReminder) => void
}

/**
 * Reminders ringing right now. Rendered through <TopLayer>, so it stays on
 * top (and clickable) even over an open modal, until you act on it.
 */
export function AlarmStack({ alarms, onOpen, onSnooze, onDone, onStop }: AlarmStackProps) {
  const { timeFormat } = usePreferences()
  if (alarms.length === 0) return null

  return (
    <TopLayer>
      <ul
        aria-live="assertive"
        className="fixed inset-x-0 top-4 z-[70] mx-auto flex w-[min(440px,calc(100vw-2rem))] flex-col gap-2"
      >
        {alarms.map((alarm) => (
          <li
            key={alarm.id}
            role="alertdialog"
            aria-label={`Reminder: ${alarm.title}`}
            className="flex animate-pop-in flex-col gap-3 rounded-2xl bg-ink p-4 text-ink-inverse shadow-modal"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-inverse/10">
                <BellRing className="size-[18px] origin-top animate-ring" aria-hidden />
              </span>
              <button
                type="button"
                onClick={() => onOpen(alarm)}
                className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left"
              >
                <span className="truncate text-[15px] font-medium">{alarm.title}</span>
                <span className="text-[12.5px] text-ink-inverse/60">
                  {[alarm.dueTime && `Due ${formatTime(alarm.dueTime, timeFormat)}`, alarm.listName]
                    .filter(Boolean)
                    .join(' · ') || 'Reminder'}
                </span>
              </button>
              <button
                type="button"
                aria-label="Stop alarm"
                title="Stop (stays in Notifications)"
                onClick={() => onStop(alarm)}
                className="-mt-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-inverse/60 transition-colors hover:bg-ink-inverse/10 hover:text-ink-inverse"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="flex gap-2 pl-12">
              <button
                type="button"
                onClick={() => onSnooze(alarm)}
                className="h-8 cursor-pointer rounded-full bg-ink-inverse/10 px-3.5 text-[13px] font-medium transition-colors hover:bg-ink-inverse/20"
              >
                Snooze 10 min
              </button>
              <button
                type="button"
                onClick={() => onDone(alarm)}
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-ink-inverse px-3.5 text-[13px] font-medium text-ink transition-opacity hover:opacity-90"
              >
                <Check className="size-3.5" aria-hidden />
                Done
              </button>
            </div>
          </li>
        ))}
      </ul>
    </TopLayer>
  )
}
