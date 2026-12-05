'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useCallback, useId, useRef, useState } from 'react'

import { useDismiss } from '@/shared/hooks/use-dismiss'
import { cn } from '@/shared/lib/cn'
import { IconButton } from '@/shared/ui'

import { NAV_POSITIONS, type NavPosition } from '../lib/nav-position'

const OPTIONS: Record<NavPosition, { label: string; bar: string }> = {
  top: { label: 'Top', bar: 'inset-x-3 top-1.5 h-1' },
  bottom: { label: 'Bottom', bar: 'inset-x-3 bottom-1.5 h-1' },
  left: { label: 'Left', bar: 'inset-y-2.5 left-1.5 w-1' },
  right: { label: 'Right', bar: 'inset-y-2.5 right-1.5 w-1' },
}

/** Where the popover opens, so it always points away from the screen edge. */
const POPOVER_PLACEMENT: Record<NavPosition, string> = {
  top: 'md:top-full md:bottom-auto md:mt-3 md:mb-0',
  bottom: '',
  left: 'md:top-0 md:bottom-auto md:left-full md:right-auto md:mb-0 md:ml-3',
  right: 'md:top-0 md:bottom-auto md:right-full md:mb-0 md:mr-3',
}

type NavPositionMenuProps = {
  position: NavPosition
  onChange: (position: NavPosition) => void
}

export function NavPositionMenu({ position, onChange }: NavPositionMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const close = useCallback(() => setOpen(false), [])

  useDismiss(rootRef, open, close)

  return (
    <div ref={rootRef} className="relative">
      <IconButton
        label="Navigation position"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={cn(open && 'bg-hover text-ink')}
      >
        <SlidersHorizontal strokeWidth={1.8} aria-hidden />
      </IconButton>

      {open ? (
        <div
          id={menuId}
          role="radiogroup"
          aria-label="Navigation position"
          className={cn(
            'absolute right-0 bottom-full z-50 mb-3 w-56 animate-pop-in rounded-2xl border border-line bg-surface p-3 shadow-pop',
            POPOVER_PLACEMENT[position],
          )}
        >
          <p className="mb-2.5 text-xs text-ink-muted">Navigation position</p>
          <div className="grid grid-cols-4 gap-1.5">
            {NAV_POSITIONS.map((option) => {
              const selected = option === position
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={OPTIONS[option].label}
                  title={OPTIONS[option].label}
                  onClick={() => onChange(option)}
                  className={cn(
                    'relative h-11 cursor-pointer rounded-[10px] border-[1.5px] bg-surface transition-colors',
                    selected ? 'border-ink' : 'border-line hover:border-line-strong',
                  )}
                >
                  <span
                    className={cn(
                      'absolute rounded-sm',
                      OPTIONS[option].bar,
                      selected ? 'bg-ink' : 'bg-line-strong',
                    )}
                  />
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 text-xs text-ink-muted">On phones it always sits at the bottom.</p>
        </div>
      ) : null}
    </div>
  )
}
