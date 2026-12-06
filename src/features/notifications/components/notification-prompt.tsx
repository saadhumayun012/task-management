'use client'

import { BellRing, X } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { cn } from '@/shared/lib/cn'

import { alarmSettingsStore, setAlarmSettings } from '../lib/alarm-settings'
import {
  notificationAccessStore,
  requestNotificationAccess,
  showTestNotification,
} from '../lib/desktop-notification'

const DISMISSED = 'notification-prompt-dismissed'
const dismissedStore = {
  subscribe(listener: () => void) {
    window.addEventListener('storage', listener)
    window.addEventListener(DISMISSED, listener)
    return () => {
      window.removeEventListener('storage', listener)
      window.removeEventListener(DISMISSED, listener)
    }
  },
  getSnapshot: () => localStorage.getItem(DISMISSED) === '1',
  getServerSnapshot: () => true,
}

/**
 * Asks once, politely, the way chat apps do: browsers only show a permission
 * dialog after a click, so the click has to be ours. Gone for good once
 * notifications are allowed, blocked or the prompt is closed.
 */
export function NotificationPrompt({ className }: { className?: string }) {
  const access = useSyncExternalStore(
    notificationAccessStore.subscribe,
    notificationAccessStore.getSnapshot,
    notificationAccessStore.getServerSnapshot,
  )
  const { notify } = useSyncExternalStore(
    alarmSettingsStore.subscribe,
    alarmSettingsStore.getSnapshot,
    alarmSettingsStore.getServerSnapshot,
  )
  const dismissed = useSyncExternalStore(
    dismissedStore.subscribe,
    dismissedStore.getSnapshot,
    dismissedStore.getServerSnapshot,
  )

  if (access !== 'default' || !notify || dismissed) return null

  function dismiss() {
    localStorage.setItem(DISMISSED, '1')
    window.dispatchEvent(new Event(DISMISSED))
  }

  async function turnOn() {
    const result = await requestNotificationAccess()
    if (result === 'granted') {
      setAlarmSettings({ notify: true })
      showTestNotification()
    }
  }

  return (
    <div
      role="region"
      aria-label="Desktop notifications"
      className={cn(
        'fixed z-30 flex w-[min(calc(100vw-2.5rem),360px)] animate-pop-in items-center gap-3 rounded-2xl border border-line bg-surface py-3 pr-2 pl-4 shadow-pop',
        className,
      )}
    >
      <BellRing className="size-[18px] shrink-0 text-ink" aria-hidden />
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink">
        Get reminders as desktop notifications
      </p>
      <button
        type="button"
        onClick={() => void turnOn()}
        className="h-8 shrink-0 cursor-pointer rounded-full bg-ink px-3 text-[13px] font-medium text-ink-inverse transition-colors hover:bg-ink/85"
      >
        Turn on
      </button>
      <button
        type="button"
        aria-label="Not now"
        title="Not now"
        onClick={dismiss}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-hover hover:text-ink [&_svg]:size-4"
      >
        <X aria-hidden />
      </button>
    </div>
  )
}
