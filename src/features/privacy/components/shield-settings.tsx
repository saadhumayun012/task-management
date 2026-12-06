'use client'

import { ShieldAlert } from 'lucide-react'
import { startTransition, useRef, useState } from 'react'

import { SettingRow } from '@/features/settings/components/setting-row'
import { toast } from '@/shared/lib/toast'
import { Button } from '@/shared/ui'

import { dismissPinReset, removeShieldPin, setShieldPin, verifyShieldPin } from '../server/actions'
import { PinPad } from './pin-pad'
import { useShield } from './shield-provider'

type Flow = 'set' | 'change' | 'remove'

/** Settings → Shield: the optional PIN. */
export function ShieldSection() {
  const { hasPin, pinReset } = useShield()
  const [flow, setFlow] = useState<Flow | null>(null)

  return (
    <div>
      <p className="pb-2 text-[13px] leading-relaxed text-ink-muted">
        The shield button in the navigation hides everything on screen. Reminders still ring.
      </p>

      {pinReset && !flow ? (
        <div className="my-2 flex flex-col gap-3 rounded-2xl bg-sunken p-4">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
            <p className="text-[13px] leading-relaxed text-ink">
              Your PIN was removed when you used <span className="font-medium">Forgot PIN</span>.
              Set a new one?
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => startTransition(() => void dismissPinReset())}
            >
              Not now
            </Button>
            <Button size="sm" onClick={() => setFlow('set')}>
              Set PIN
            </Button>
          </div>
        </div>
      ) : null}

      <SettingRow
        label="PIN"
        hint={hasPin ? 'Needed to show the screen again' : 'Off · a click shows the screen again'}
      >
        {/* After a reset the notice above has the Set PIN button. */}
        {flow || (pinReset && !hasPin) ? null : hasPin ? (
          <div className="flex gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => setFlow('change')}>
              Change
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setFlow('remove')}>
              Remove
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setFlow('set')}>
            Set PIN
          </Button>
        )}
      </SettingRow>

      {flow ? (
        <PinFlow
          key={flow}
          flow={flow}
          onClose={(message) => {
            setFlow(null)
            if (message) toast({ message })
          }}
        />
      ) : null}
    </div>
  )
}

type Step = 'current' | 'new' | 'confirm'

const PROMPTS: Record<Step, string> = {
  current: 'Enter your current PIN',
  new: 'Choose a 4-digit PIN',
  confirm: 'Enter it again',
}

/** Set, change or remove the PIN, one step at a time. */
function PinFlow({ flow, onClose }: { flow: Flow; onClose: (message?: string) => void }) {
  const { locked } = useShield()
  const [step, setStep] = useState<Step>(flow === 'set' ? 'new' : 'current')
  const currentPin = useRef<string | undefined>(undefined)
  const firstPin = useRef<string | undefined>(undefined)

  async function complete(pin: string) {
    if (step === 'current') {
      const result = flow === 'remove' ? await removeShieldPin(pin) : await verifyShieldPin(pin)
      if (!result.ok) return result.error
      if (flow === 'remove') return void onClose('PIN removed')
      currentPin.current = pin
      setStep('new')
      return null
    }
    if (step === 'new') {
      firstPin.current = pin
      setStep('confirm')
      return null
    }
    if (pin !== firstPin.current) {
      setStep('new')
      return 'Those didn’t match. Choose a PIN again.'
    }
    const result = await setShieldPin({ pin, currentPin: currentPin.current })
    if (!result.ok) return result.error
    onClose(flow === 'set' ? 'PIN set' : 'PIN changed')
    return null
  }

  return (
    <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-line py-5">
      {/* Not while the shield's own pad is up: one keyboard, one pad. */}
      <PinPad prompt={PROMPTS[step]} onComplete={complete} listen={!locked} />
      <Button variant="ghost" size="sm" onClick={() => onClose()}>
        Cancel
      </Button>
    </div>
  )
}
