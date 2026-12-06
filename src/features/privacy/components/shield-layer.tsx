'use client'

import { EyeOff, Lock } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

import { routes } from '@/config/routes'
import { Button } from '@/shared/ui'

import { forgotShieldPin } from '../server/actions'
import { PinPad } from './pin-pad'
import { useShield } from './shield-provider'

/** The screen while the shield is up. */
export function ShieldLayer() {
  const { locked } = useShield()
  return locked ? <Cover /> : null
}

/**
 * A modal <dialog>: it sits above any open modal and makes the page inert.
 * The page behind it is hidden too (see AppShell). Alarms
 * still show on top (TopLayer renders them inside it).
 */
function Cover() {
  const { hasPin, unlock } = useShield()
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      data-shield
      aria-label="Screen hidden"
      onCancel={(event) => {
        event.preventDefault() // Esc: only opens it when there's no PIN
        if (!hasPin) void unlock()
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:animate-fade-in backdrop:bg-canvas/70 backdrop:backdrop-blur-2xl"
    >
      {hasPin ? (
        <div className="flex size-full items-center justify-center p-4">
          <PinScreen />
        </div>
      ) : (
        <button
          type="button"
          autoFocus
          onClick={() => void unlock()}
          className="flex size-full cursor-pointer items-center justify-center outline-none"
        >
          <span className="flex animate-fade-in items-center gap-2 rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-ink-muted shadow-float">
            <EyeOff className="size-4" aria-hidden />
            Hidden · Click to show
          </span>
        </button>
      )}
    </dialog>
  )
}

function PinScreen() {
  const { unlock } = useShield()
  const [forgot, setForgot] = useState(false)
  const [leaving, setLeaving] = useState(false)

  async function signOut() {
    setLeaving(true)
    await forgotShieldPin()
    window.location.assign(routes.signIn) // a clean start: nothing of the old page stays
  }

  return (
    <div
      tabIndex={-1}
      autoFocus
      className="flex w-[300px] max-w-full animate-pop-in flex-col items-center gap-5 rounded-3xl bg-surface px-6 pt-7 pb-5 shadow-float outline-none"
    >
      {forgot ? (
        <>
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-[15px] font-semibold">Forgot your PIN?</p>
            <p className="text-[13px] leading-relaxed text-ink-muted">
              You&apos;ll be signed out and the PIN removed. Sign in with your account password,
              then set a new PIN in Settings.
            </p>
          </div>
          <div className="flex w-full gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setForgot(false)}>
              Cancel
            </Button>
            <Button className="flex-1" disabled={leaving} onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </>
      ) : (
        <>
          <Lock className="size-5 text-ink-muted" strokeWidth={1.8} aria-hidden />
          <PinPad
            prompt="Enter PIN"
            onComplete={async (pin) => {
              const result = await unlock(pin)
              return result.ok ? null : result.error
            }}
          />
          <button
            type="button"
            onClick={() => setForgot(true)}
            className="h-8 cursor-pointer rounded-full px-3 text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            Forgot PIN?
          </button>
        </>
      )}
    </div>
  )
}
