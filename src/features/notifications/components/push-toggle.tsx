'use client'

import { BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'

import { toast } from '@/shared/lib/toast'
import { Switch } from '@/shared/ui'

import { currentSubscription, isPushSupported, serialize, subscribe } from '../lib/push-client'
import { removePushSubscription, savePushSubscription } from '../server/actions'

type Status = 'loading' | 'unsupported' | 'blocked' | 'off' | 'on'

const HINTS: Partial<Record<Status, string>> = {
  blocked: 'Blocked in browser settings',
  on: 'Even when the app is closed',
  off: 'Get a system alert when a reminder is due',
}

/** One row: turn real system notifications on or off for this browser. */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [status, setStatus] = useState<Status>('loading')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function detect() {
      if (!isPushSupported()) return 'unsupported'
      if (Notification.permission === 'denied') return 'blocked'
      const existing = await currentSubscription()
      // Re-save quietly: keeps the server in step if it lost the row.
      if (existing) void savePushSubscription(serialize(existing))
      return existing ? 'on' : 'off'
    }
    detect()
      .then((next) => !cancelled && setStatus(next))
      .catch(() => !cancelled && setStatus('unsupported'))
    return () => {
      cancelled = true
    }
  }, [])

  async function toggle(next: boolean) {
    setBusy(true)
    try {
      if (next) {
        const subscription = await subscribe(publicKey)
        if (!subscription) {
          setStatus(Notification.permission === 'denied' ? 'blocked' : 'off')
          return
        }
        const result = await savePushSubscription(serialize(subscription))
        if (!result.ok) throw new Error(result.error)
        setStatus('on')
      } else {
        const subscription = await currentSubscription()
        if (subscription) {
          await removePushSubscription(subscription.endpoint)
          await subscription.unsubscribe()
        }
        setStatus('off')
      }
    } catch {
      toast({ message: 'Couldn’t change alerts on this device', tone: 'danger' })
    } finally {
      setBusy(false)
    }
  }

  if (status === 'unsupported' || status === 'loading') return null

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-sunken/70 px-4 py-3">
      <BellRing className="size-[18px] shrink-0 text-ink-muted" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-ink">Alerts on this device</span>
        <span className="text-xs text-ink-muted">{HINTS[status]}</span>
      </div>
      <Switch
        aria-label="Alerts on this device"
        checked={status === 'on'}
        disabled={busy || status === 'blocked'}
        onCheckedChange={toggle}
      />
    </div>
  )
}
