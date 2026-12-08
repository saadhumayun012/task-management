'use client'

import { Check, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import { routes } from '@/config/routes'
import { cn } from '@/shared/lib/cn'
import { Button, IconButton, TopLayer } from '@/shared/ui'

import { TOUR_PAGE_NAMES, TOUR_STEPS, type TourStep } from '../lib/steps'

type Box = { top: number; left: number; width: number; height: number }

/** Room around the highlighted element, and between the card and the screen edge. */
const PAD = 6
const GAP = 14
const EDGE = 12
/**
 * How long to look for the element once its page has loaded, before moving
 * on (it may not exist on this screen size). The clock starts only when the
 * page is ready: a modal from the server can take seconds to arrive on a
 * cold start, and counting from the click skipped all its steps.
 */
const WAIT_MS = 2000
/** Never wait longer than this in all, even if the page seems stuck. */
const MAX_WAIT_MS = 15000

/** The step's page is on screen and done loading (no skeleton left). */
function pageReady(step: TourStep) {
  const modal = document.querySelector('dialog[open]:not([data-shield])')
  if (step.path !== routes.home && !modal) return false
  return !document.querySelector('[aria-busy="true"]')
}

const find = (name: string) => document.querySelector<HTMLElement>(`[data-tour="${name}"]`)
const findTarget = (step: TourStep) => find(step.target)

const boxOf = (rect: DOMRect, pad: number): Box => ({
  top: Math.round(rect.top - pad),
  left: Math.round(rect.left - pad),
  width: Math.round(rect.width + pad * 2),
  height: Math.round(rect.height + pad * 2),
})

const sameBox = (a: Box | null, b: Box) =>
  !!a && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height

// A menu opened from the highlighted element (Group, a date picker…).
const menuIsOpen = () => !!document.querySelector('[aria-haspopup][aria-expanded="true"]')

type TourProps = {
  step: TourStep
  number: number
  total: number
  onNext: () => void
  onBack?: () => void
  /** Go straight to a stop (0-based), from the step list. */
  onJump: (index: number) => void
  /** The element never appeared. */
  onSkip: () => void
  onClose: () => void
}

/**
 * Dims the page around one element and explains it in a small card. Only
 * a picture: clicks go through, so the element (and the rest of the app)
 * can be used while the tour is open.
 */
export function Tour({ step, number, total, onNext, onBack, onJump, onSkip, onClose }: TourProps) {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)
  const [hole, setHole] = useState<Box | null>(null)
  // The area the card must not cover (defaults to the hole).
  const [area, setArea] = useState<Box | null>(null)
  // The step list is open in the card.
  const [picking, setPicking] = useState(false)
  const pickingRef = useRef(false)
  useEffect(() => {
    pickingRef.current = picking
  }, [picking])
  // While a menu is open, step out of its way.
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const last = number === total

  // Track the element every frame: modals animate in, pages reflow, menus open.
  const skipRef = useRef(onSkip)
  useEffect(() => {
    skipRef.current = onSkip
  })
  useEffect(() => {
    const started = performance.now()
    let readyAt: number | null = null
    let scrolled = false
    let frame = 0
    let box: Box | null = null
    let avoidBox: Box | null = null
    const tick = () => {
      const el = findTarget(step)
      const rect = el?.getBoundingClientRect()
      if (!el || !rect || rect.width === 0) {
        const now = performance.now()
        if (readyAt === null && pageReady(step)) readyAt = now
        const gaveUp = readyAt !== null ? now - readyAt > WAIT_MS : now - started > MAX_WAIT_MS
        if (gaveUp) return skipRef.current()
      } else {
        if (!scrolled) {
          el.scrollIntoView({ block: 'nearest' })
          if ('select' in step) el.click()
          scrolled = true
        }
        const next = boxOf(rect, PAD)
        if (!sameBox(box, next)) setHole((box = next))
        const avoid = 'avoid' in step ? find(step.avoid)?.getBoundingClientRect() : undefined
        if (avoid) {
          const nextAvoid = boxOf(avoid, 0)
          if (!sameBox(avoidBox, nextAvoid)) setArea((avoidBox = nextAvoid))
        }
        const open = menuIsOpen()
        if (open !== pausedRef.current) setPaused((pausedRef.current = open))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [step])

  // Put the card below the element, or above, beside it, wherever it fits.
  useLayoutEffect(() => {
    const el = cardRef.current
    const zone = area ?? hole
    if (!zone || !el) return
    const w = el.offsetWidth
    const h = el.offsetHeight
    const vw = document.documentElement.clientWidth
    const vh = window.innerHeight
    const below = zone.top + zone.height + GAP
    const above = zone.top - GAP - h
    const right = zone.left + zone.width + GAP
    const left = zone.left - GAP - w
    const midX = zone.left + zone.width / 2 - w / 2
    const midY = zone.top + zone.height / 2 - h / 2
    const spots = [
      { top: below, left: midX, fits: below + h <= vh - EDGE },
      { top: above, left: midX, fits: above >= EDGE },
      { top: midY, left: right, fits: right + w <= vw - EDGE },
      { top: midY, left, fits: left >= EDGE },
      // Nowhere free (a big element on a phone): sit at the bottom.
      { top: vh - h - EDGE, left: midX, fits: true },
    ]
    const spot = spots.find((s) => s.fits)!
    const clamp = (value: number, max: number) => Math.min(Math.max(value, EDGE), max - EDGE)
    el.style.top = `${clamp(spot.top, vh - h)}px`
    el.style.left = `${clamp(spot.left, vw - w)}px`
    el.style.opacity = '1'
  }, [hole, area, picking])

  // Escape closes the tour (not the modal under it); arrows move, unless typing.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (pausedRef.current) return
      const typing = (event.target as HTMLElement | null)?.closest(
        'input, textarea, [contenteditable]',
      )
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (pickingRef.current) setPicking(false)
        else onClose()
      } else if (!typing && event.key === 'ArrowRight') onNext()
      else if (!typing && event.key === 'ArrowLeft') onBack?.()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onNext, onBack, onClose])

  if (!hole) return null

  return (
    <TopLayer>
      {/* With an area (a Settings tab), the whole panel stays lit so its
          content can be read, and a ring marks the tab itself. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none fixed z-[60] shadow-[0_0_0_9999px_rgb(0_0_0/0.5)] transition-[top,left,width,height,opacity] duration-300 ease-out-soft',
          area ? 'rounded-3xl max-sm:rounded-b-none' : 'rounded-[20px] ring-2 ring-white/80',
          paused && 'opacity-0',
        )}
        style={area ?? hole}
      />
      {area ? (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none fixed z-[60] rounded-xl ring-2 ring-ink transition-[top,left,width,height,opacity] duration-300 ease-out-soft',
            paused && 'opacity-0',
          )}
          style={{
            top: hole.top + 2,
            left: hole.left + 2,
            width: hole.width - 4,
            height: hole.height - 4,
          }}
        />
      ) : null}
      <div
        ref={cardRef}
        role="dialog"
        aria-labelledby={titleId}
        className={cn(
          'fixed z-[61] w-[300px] max-w-[calc(100vw-24px)] rounded-2xl border border-line bg-surface p-4 text-ink shadow-pop transition-opacity duration-200',
          paused && 'pointer-events-none invisible',
        )}
        style={{ top: 0, left: 0, opacity: 0 }}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-expanded={picking}
            aria-label={`Step ${number} of ${total}. Go to a step`}
            onClick={() => setPicking((open) => !open)}
            className="-ml-1.5 flex h-7 cursor-pointer items-center gap-1 rounded-full px-1.5 text-xs font-medium text-ink-subtle tabular-nums transition-colors hover:bg-hover hover:text-ink"
          >
            {number}/{total}
            <ChevronDown
              aria-hidden
              className={cn('size-3.5 transition-transform', picking && 'rotate-180')}
            />
          </button>
          <IconButton label="Close tour" onClick={onClose} className="-mt-1.5 -mr-1.5 size-8">
            <X aria-hidden />
          </IconButton>
        </div>
        {picking ? (
          <ol aria-label="Tour steps" className="-mx-2 mt-1 max-h-64 overflow-y-auto">
            {TOUR_STEPS.map((item, index) => (
              <li key={item.target}>
                <button
                  type="button"
                  onClick={() => {
                    setPicking(false)
                    onJump(index)
                  }}
                  aria-current={index === number - 1 ? 'step' : undefined}
                  className={cn(
                    'flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-[13px] transition-colors hover:bg-hover',
                    index === number - 1 && 'font-medium',
                  )}
                >
                  <span className="w-5 shrink-0 text-ink-subtle tabular-nums">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  {index === number - 1 ? (
                    <Check aria-hidden className="size-3.5 shrink-0" />
                  ) : (
                    <span className="shrink-0 text-[11px] text-ink-subtle">
                      {TOUR_PAGE_NAMES[item.path]}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <>
            <h2 id={titleId} className="mt-1 text-[15px] font-semibold">
              {step.title}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{step.text}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <div aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
                <div
                  className="h-full rounded-full bg-ink"
                  style={{ width: `${(number / total) * 100}%` }}
                />
              </div>
              <div className="flex gap-1.5">
                {onBack ? (
                  <Button variant="ghost" size="sm" onClick={onBack}>
                    Back
                  </Button>
                ) : null}
                <Button size="sm" onClick={onNext}>
                  {last ? 'Done' : 'Next'}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </TopLayer>
  )
}
