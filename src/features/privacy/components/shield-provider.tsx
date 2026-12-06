'use client'

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { ok, type ActionResult } from '@/shared/lib/action-result'

import type { ShieldState } from '../lib/shield'
import { lockShield, unlockShield } from '../server/actions'

type ShieldContextValue = ShieldState & {
  lock: () => void
  /** Resolves with the server's answer; a wrong PIN leaves the shield up. */
  unlock: (pin?: string) => Promise<ActionResult>
}

const ShieldContext = createContext<ShieldContextValue | null>(null)

/** Other tabs of the app follow along: one shield per device. */
const CHANNEL = 'shield'
type ChannelMessage = 'locked' | 'unlocked'

function tell(message: ChannelMessage) {
  const channel = new BroadcastChannel(CHANNEL)
  channel.postMessage(message)
  channel.close()
}

/**
 * Starts the page over: with a PIN, the server only sends data while the
 * shield is down, so a reload is what wipes it from (or brings it back to)
 * this tab's memory.
 */
const reload = () => window.location.reload()

export function ShieldProvider({ state, children }: { state: ShieldState; children: ReactNode }) {
  const [locked, setLocked] = useState(state.locked)
  const { hasPin, pinReset } = state

  // Locked somewhere else (another tab that this one didn't hear from): the
  // server says so on this tab's next refresh, which happens when you switch
  // to it and every few minutes. Follow it.
  const [serverLocked, setServerLocked] = useState(state.locked)
  if (state.locked !== serverLocked) {
    setServerLocked(state.locked)
    setLocked(state.locked)
  }
  const lockedOnArrival = useRef(state.locked)
  useEffect(() => {
    // This page came with data, now locked with a PIN: start over without it.
    if (state.locked && hasPin && !lockedOnArrival.current) reload()
  }, [state.locked, hasPin])

  const lock = useCallback(() => {
    setLocked(true) // covered at once; the server lock follows
    void lockShield().then((result) => {
      if (!result.ok) return
      tell('locked')
      if (hasPin) reload()
    })
  }, [hasPin])

  const unlock = useCallback(
    async (pin?: string) => {
      if (!hasPin) {
        setLocked(false)
        void unlockShield().then(() => tell('unlocked'))
        return ok(undefined)
      }
      const result = await unlockShield(pin)
      if (result.ok) {
        tell('unlocked')
        reload()
      }
      return result
    },
    [hasPin],
  )

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL)
    channel.onmessage = ({ data }: MessageEvent<ChannelMessage>) => {
      if (hasPin) reload()
      else setLocked(data === 'locked')
    }
    return () => channel.close()
  }, [hasPin])

  const value = useMemo(
    () => ({ locked, hasPin, pinReset, lock, unlock }),
    [locked, hasPin, pinReset, lock, unlock],
  )
  return <ShieldContext value={value}>{children}</ShieldContext>
}

export function useShield() {
  const context = use(ShieldContext)
  if (!context) throw new Error('useShield must be used inside <ShieldProvider>')
  return context
}
