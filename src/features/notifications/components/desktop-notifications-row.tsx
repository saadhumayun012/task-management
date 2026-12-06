'use client'

import { BellRing } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { toast } from '@/shared/lib/toast'
import { Switch } from '@/shared/ui'

import { alarmSettingsStore, setAlarmSettings } from '../lib/alarm-settings'
import {
  notificationAccessStore,
  requestNotificationAccess,
  showTestNotification,
  type NotificationAccess,
} from '../lib/desktop-notification'

const HINTS: Record<NotificationAccess, string> = {
  granted: 'Like a chat app: while the app is open in a tab',
  default: 'Like a chat app: while the app is open in a tab',
  denied: 'Blocked — allow notifications from the lock icon in the address bar',
  unsupported: 'This browser can’t show them',
}

/** System notifications from the open tab. No push service, nothing in the background. */
export function DesktopNotificationsRow() {
  const { notify } = useSyncExternalStore(
    alarmSettingsStore.subscribe,
    alarmSettingsStore.getSnapshot,
    alarmSettingsStore.getServerSnapshot,
  )
  const access = useSyncExternalStore(
    notificationAccessStore.subscribe,
    notificationAccessStore.getSnapshot,
    notificationAccessStore.getServerSnapshot,
  )

  async function toggle(next: boolean) {
    if (!next) return setAlarmSettings({ notify: false })
    const result = access === 'granted' ? access : await requestNotificationAccess()
    setAlarmSettings({ notify: result === 'granted' })
    if (result === 'granted') showTestNotification()
  }

  const on = notify && access === 'granted'
  const blocked = access === 'denied' || access === 'unsupported'

  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl bg-sunken/70 px-4 py-3">
      <BellRing className="size-[18px] shrink-0 text-ink-muted" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-ink">Desktop notifications</span>
        <span className={blocked ? 'text-xs text-danger' : 'text-xs text-ink-muted'}>
          {HINTS[access]}
        </span>
      </div>
      {on ? (
        <button
          type="button"
          onClick={() => {
            if (!showTestNotification()) {
              toast({ message: 'Couldn’t show a notification', tone: 'danger' })
            }
          }}
          className="h-8 cursor-pointer rounded-full px-3 text-[13px] font-medium text-ink-muted transition-colors hover:bg-line hover:text-ink"
        >
          Test
        </button>
      ) : null}
      <Switch
        aria-label="Desktop notifications"
        checked={on}
        disabled={blocked}
        onCheckedChange={(next) => void toggle(next)}
      />
    </div>
  )
}
