'use client'

import { BellRing } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'

import { Switch } from '@/shared/ui'

import { alarmSettingsStore, setAlarmSettings } from '../lib/alarm-settings'
import { desktopNotificationsSupported } from '../lib/desktop-notification'

type Permission = NotificationPermission | 'unsupported'

const HINTS: Record<Permission, string> = {
  granted: 'While the app is open in a tab',
  default: 'While the app is open in a tab',
  denied: 'Blocked — allow notifications from the lock icon in the address bar',
  unsupported: 'This browser can’t show them',
}

/** Desktop notifications from the open tab. No push service, nothing in the background. */
export function DesktopNotificationsRow() {
  const { notify } = useSyncExternalStore(
    alarmSettingsStore.subscribe,
    alarmSettingsStore.getSnapshot,
    alarmSettingsStore.getServerSnapshot,
  )
  const [permission, setPermission] = useState<Permission>('default')

  useEffect(() => {
    // Read after mount: the server has no idea what this browser allows.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with a browser API
    setPermission(desktopNotificationsSupported() ? Notification.permission : 'unsupported')
  }, [])

  async function toggle(next: boolean) {
    if (!next) return setAlarmSettings({ notify: false })
    const result =
      Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission
    setPermission(result)
    setAlarmSettings({ notify: result === 'granted' })
  }

  const on = notify && permission === 'granted'
  const blocked = permission === 'denied' || permission === 'unsupported'

  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl bg-sunken/70 px-4 py-3">
      <BellRing className="size-[18px] shrink-0 text-ink-muted" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-ink">Desktop notifications</span>
        <span className={blocked ? 'text-xs text-danger' : 'text-xs text-ink-muted'}>
          {HINTS[permission]}
        </span>
      </div>
      <Switch
        aria-label="Desktop notifications"
        checked={on}
        disabled={blocked}
        onCheckedChange={(next) => void toggle(next)}
      />
    </div>
  )
}
