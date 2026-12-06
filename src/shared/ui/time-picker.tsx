'use client'

import { Clock3, Keyboard } from 'lucide-react'
import { useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react'

import { cn } from '@/shared/lib/cn'

/* ── Which face to show: remembered per device ─────────────────────────── */

type Mode = 'digital' | 'analog'
const MODE_KEY = 'time-picker-mode'
const MODE_EVENT = 'time-picker-mode-change'

const modeStore = {
  subscribe(listener: () => void) {
    window.addEventListener(MODE_EVENT, listener)
    window.addEventListener('storage', listener)
    return () => {
      window.removeEventListener(MODE_EVENT, listener)
      window.removeEventListener('storage', listener)
    }
  },
  getSnapshot: (): Mode => (localStorage.getItem(MODE_KEY) === 'analog' ? 'analog' : 'digital'),
  getServerSnapshot: (): Mode => 'digital',
}

function setMode(mode: Mode) {
  localStorage.setItem(MODE_KEY, mode)
  window.dispatchEvent(new Event(MODE_EVENT))
}

/* ── Geometry of the dial ──────────────────────────────────────────────── */

const SIZE = 216
const CENTER = SIZE / 2
const OUTER = 84
const INNER = 56
const pad = (n: number) => String(n).padStart(2, '0')

/** Clockwise from 12 o'clock, in degrees. */
function angleAt(x: number, y: number) {
  const degrees = (Math.atan2(x - CENTER, CENTER - y) * 180) / Math.PI
  return (degrees + 360) % 360
}

function point(index: number, of: number, radius: number) {
  const radians = ((index / of) * 360 * Math.PI) / 180
  return { x: CENTER + radius * Math.sin(radians), y: CENTER - radius * Math.cos(radians) }
}

/* ── The picker ────────────────────────────────────────────────────────── */

type TimePickerProps = {
  /** `HH:MM`, 24-hour; null = no time yet. */
  value: string | null
  onChange: (value: string) => void
  /** Show a 12-hour clock (with AM/PM) or a 24-hour one. */
  hour12: boolean
  /** Accessible name of the time field, e.g. "At". */
  label: string
  disabled?: boolean
  /** Shown at the start of the row (the visible label). */
  children?: ReactNode
}

/**
 * A time field with two faces: digital (type it) and analog (tap or drag on
 * a clock). Both edit the same `HH:MM` value.
 */
export function TimePicker({
  value,
  onChange,
  hour12,
  label,
  disabled,
  children,
}: TimePickerProps) {
  const mode = useSyncExternalStore(
    modeStore.subscribe,
    modeStore.getSnapshot,
    modeStore.getServerSnapshot,
  )
  const analog = mode === 'analog' && !disabled
  const [stage, setStage] = useState<Stage>('hour')
  const face = { value, onChange, hour12, stage, onStage: setStage }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 px-1">
        {children}
        {analog ? (
          <AnalogReadout {...face} />
        ) : (
          <input
            type="time"
            aria-label={label}
            value={value ?? ''}
            disabled={disabled}
            onChange={(event) => event.target.value && onChange(event.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-[13px] outline-none focus:border-ink disabled:opacity-40"
          />
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMode(analog ? 'digital' : 'analog')}
          aria-label={analog ? 'Type the time' : 'Pick on a clock'}
          title={analog ? 'Digital' : 'Analog clock'}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-hover hover:text-ink disabled:cursor-default disabled:opacity-40 [&_svg]:size-4"
        >
          {analog ? <Keyboard aria-hidden /> : <Clock3 aria-hidden />}
        </button>
      </div>
      {analog ? <ClockFace {...face} /> : null}
    </div>
  )
}

/* ── Analog: the readout above the dial ────────────────────────────────── */

type Stage = 'hour' | 'minute'

type FaceProps = {
  value: string | null
  onChange: (value: string) => void
  hour12: boolean
  /** Which hand is being set. */
  stage: Stage
  onStage: (stage: Stage) => void
}

function parse(value: string | null) {
  const [h = 9, m = 0] = (value ?? '09:00').split(':').map(Number)
  return { h, m }
}

function AnalogReadout({ value, onChange, hour12, stage, onStage }: FaceProps) {
  const { h, m } = parse(value)
  const pm = h >= 12
  const shownHour = hour12 ? (h % 12 === 0 ? 12 : h % 12) : h

  const segment = (active: boolean) =>
    cn(
      'h-8 cursor-pointer rounded-lg px-1.5 text-[15px] font-semibold tabular-nums transition-colors',
      active ? 'bg-sunken text-ink' : 'text-ink-muted hover:text-ink',
    )

  return (
    <div className="flex flex-1 items-center gap-1">
      <div className="flex items-center" aria-live="polite">
        <button
          type="button"
          aria-label="Set hour"
          className={segment(stage === 'hour')}
          onClick={() => onStage('hour')}
        >
          {value ? pad(shownHour) : '--'}
        </button>
        <span className="text-[15px] font-semibold text-ink-muted">:</span>
        <button
          type="button"
          aria-label="Set minutes"
          className={segment(stage === 'minute')}
          onClick={() => onStage('minute')}
        >
          {value ? pad(m) : '--'}
        </button>
      </div>
      {hour12 ? (
        <div
          role="radiogroup"
          aria-label="AM or PM"
          className="ml-auto flex rounded-lg bg-sunken p-0.5"
        >
          {(['AM', 'PM'] as const).map((half) => {
            const on = (half === 'PM') === pm
            return (
              <button
                key={half}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && onChange(`${pad((h + 12) % 24)}:${pad(m)}`)}
                className={cn(
                  'h-7 cursor-pointer rounded-md px-2 text-[12px] font-semibold transition-colors',
                  on ? 'bg-surface text-ink shadow-lift' : 'text-ink-muted hover:text-ink',
                )}
              >
                {half}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/* ── Analog: the dial ──────────────────────────────────────────────────── */

function ClockFace({ value, onChange, hour12, stage, onStage }: FaceProps) {
  const { h, m } = parse(value)
  const svgRef = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState(false)

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = svgRef.current!.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * SIZE
    const y = ((event.clientY - box.top) / box.height) * SIZE
    const angle = angleAt(x, y)

    if (stage === 'minute') {
      onChange(`${pad(h)}:${pad(Math.round(angle / 6) % 60)}`)
      return
    }
    const index = Math.round(angle / 30) % 12
    let hour: number
    if (hour12) {
      hour = (index % 12) + (h >= 12 ? 12 : 0) // keep AM/PM
    } else {
      const inner = Math.hypot(x - CENTER, y - CENTER) < (OUTER + INNER) / 2
      hour = inner ? (index === 0 ? 0 : index + 12) : index === 0 ? 12 : index
    }
    onChange(`${pad(hour)}:${pad(m)}`)
  }

  // Where the hand points.
  const hand =
    stage === 'minute'
      ? point(m, 60, OUTER)
      : point(h % 12, 12, !hour12 && (h === 0 || h > 12) ? INNER : OUTER)

  const hourLabels = Array.from({ length: 12 }, (_, i) => ({
    i,
    text: String(i === 0 ? 12 : i),
    r: OUTER,
  }))
  const labels =
    stage === 'minute'
      ? Array.from({ length: 12 }, (_, i) => ({ i: i * 5, text: pad(i * 5), r: OUTER, of: 60 }))
      : [
          ...hourLabels.map((l) => ({ ...l, of: 12 })),
          ...(hour12
            ? []
            : Array.from({ length: 12 }, (_, i) => ({
                i,
                text: i === 0 ? '00' : String(i + 12),
                r: INNER,
                of: 12,
              }))),
        ]
  const selected = (label: { i: number; r: number; of: number }) =>
    value !== null &&
    (stage === 'minute'
      ? label.i === m
      : label.i === h % 12 && label.r === (!hour12 && (h === 0 || h > 12) ? INNER : OUTER))

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={stage === 'minute' ? 'Clock: pick the minutes' : 'Clock: pick the hour'}
      className="mx-auto size-[216px] cursor-pointer touch-none select-none"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
        pick(event)
      }}
      onPointerMove={(event) => dragging && pick(event)}
      onPointerUp={() => {
        setDragging(false)
        if (stage === 'hour') onStage('minute') // like a real clock app: hour, then minutes
      }}
    >
      <circle cx={CENTER} cy={CENTER} r={CENTER - 2} className="fill-sunken" />
      {value !== null ? (
        <>
          <line
            x1={CENTER}
            y1={CENTER}
            x2={hand.x}
            y2={hand.y}
            strokeWidth={2}
            className="stroke-ink"
          />
          <circle cx={CENTER} cy={CENTER} r={3.5} className="fill-ink" />
          <circle cx={hand.x} cy={hand.y} r={16} className="fill-ink" />
        </>
      ) : null}
      {labels.map((label) => {
        const at = point(label.i, label.of, label.r)
        const on = selected(label)
        return (
          <text
            key={`${label.r}-${label.i}`}
            x={at.x}
            y={at.y}
            textAnchor="middle"
            dominantBaseline="central"
            className={cn(
              'pointer-events-none',
              label.r === INNER ? 'text-[11px]' : 'text-[13px]',
              on
                ? 'fill-ink-inverse font-semibold'
                : label.r === INNER
                  ? 'fill-ink-muted'
                  : 'fill-ink',
            )}
          >
            {label.text}
          </text>
        )
      })}
    </svg>
  )
}
