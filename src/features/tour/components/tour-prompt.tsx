'use client'

import { Info } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '@/shared/ui'

type TourPromptProps =
  { kind: 'ask'; onStart: () => void; onLater: () => void } | { kind: 'later'; onDone: () => void }

/** A small card at the bottom: asks before the first tour, or says where to find it. */
export function TourPrompt(props: TourPromptProps) {
  const onDone = props.kind === 'later' ? props.onDone : undefined

  // The "where to find it" note goes away on its own.
  useEffect(() => {
    if (!onDone) return
    const timer = setTimeout(onDone, 8000)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div
      role="dialog"
      aria-labelledby="tour-prompt-title"
      className="fixed inset-x-3 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] z-[61] mx-auto w-auto max-w-[360px] animate-fade-in rounded-2xl border border-line bg-surface p-4 text-ink shadow-pop"
    >
      {props.kind === 'ask' ? (
        <>
          <h2 id="tour-prompt-title" className="text-[15px] font-semibold">
            Take a quick tour?
          </h2>
          <p className="mt-1 text-sm text-ink-muted">See what everything does. About a minute.</p>
          <div className="mt-4 flex justify-end gap-1.5">
            <Button variant="ghost" size="sm" onClick={props.onLater}>
              Not now
            </Button>
            <Button size="sm" onClick={props.onStart} autoFocus>
              Start
            </Button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <Info aria-hidden className="size-4 shrink-0 text-ink-subtle" />
          <p id="tour-prompt-title" className="flex-1 text-sm whitespace-nowrap text-ink-muted">
            Tour anytime: <span className="text-ink">Settings → General</span>
          </p>
          <Button size="sm" onClick={props.onDone} autoFocus>
            OK
          </Button>
        </div>
      )}
    </div>
  )
}
