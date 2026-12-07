'use client'

import { usePathname, useRouter } from 'next/navigation'
import { createContext, use, useState, type ReactNode } from 'react'

import { routes } from '@/config/routes'
import { useShield } from '@/features/privacy/components/shield-provider'

import { TOUR_STEPS } from '../lib/steps'
import { finishTour } from '../server/actions'
import { Tour } from './tour'
import { TourPrompt } from './tour-prompt'

const TourContext = createContext<{ start: () => void; active: boolean }>({
  start: () => {},
  active: false,
})

/** Start the tour again (Settings); `active` while the tour or its offer is on screen. */
export const useTour = () => use(TourContext)

/**
 * Offers the tour the first time (it never starts by itself), and runs it
 * again when asked from Settings.
 * The user can use the app while it's open: when they go to another page
 * (tap +, close a modal), the tour jumps to the next stop on that page.
 */
export function TourProvider({ seen, children }: { seen: boolean; children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { locked } = useShield()
  const [index, setIndex] = useState<number | null>(null)
  // First visit: ask first. "Not now" then says where the tour lives.
  const [prompt, setPrompt] = useState<'ask' | 'later' | null>(seen ? null : 'ask')
  const [lastPath, setLastPath] = useState(pathname)

  // Follow the user: on a new page, move to the next stop that lives there.
  if (pathname !== lastPath) {
    setLastPath(pathname)
    if (index !== null && TOUR_STEPS[index]?.path !== pathname) {
      const ahead = TOUR_STEPS.findIndex((step, i) => i > index && step.path === pathname)
      if (ahead !== -1) setIndex(ahead)
    }
  }

  const step = index === null ? undefined : TOUR_STEPS[index]

  function finish() {
    setIndex(null)
    void finishTour()
  }

  // Pushing "/" leaves a modal route open (Next keeps the @modal slot),
  // so leave a modal the way its own Close does: one step back.
  function open(path: string) {
    if (path === pathname) return
    const inModal = !!document.querySelector('dialog[open]:not([data-shield])')
    if (path === routes.home && inModal) router.back()
    else router.push(path, { scroll: false })
  }

  function goTo(next: number) {
    const target = TOUR_STEPS[next]
    if (!target) return finish()
    setIndex(next)
    open(target.path)
  }

  function start() {
    setPrompt(null)
    setIndex(0)
    open(routes.home)
  }

  return (
    <TourContext value={{ start, active: prompt !== null || index !== null }}>
      {children}
      {prompt === 'ask' && !locked ? (
        <TourPrompt
          kind="ask"
          onStart={start}
          onLater={() => {
            setPrompt('later')
            void finishTour()
          }}
        />
      ) : null}
      {prompt === 'later' && !locked ? (
        <TourPrompt kind="later" onDone={() => setPrompt(null)} />
      ) : null}
      {step && index !== null && !locked && pathname === step.path ? (
        <Tour
          key={index}
          step={step}
          number={index + 1}
          total={TOUR_STEPS.length}
          onNext={() => goTo(index + 1)}
          onBack={index > 0 ? () => goTo(index - 1) : undefined}
          onJump={goTo}
          onSkip={() => goTo(index + 1)}
          onClose={finish}
        />
      ) : null}
    </TourContext>
  )
}
