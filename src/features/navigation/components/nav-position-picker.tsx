'use client'

import { cn } from '@/shared/lib/cn'

import { NAV_POSITIONS, type NavPosition } from '../lib/nav-position'
import { useNavPosition } from './nav-position-context'

/** Each option is a tiny screen with the nav drawn where it would sit. */
const OPTIONS: Record<NavPosition, { label: string; bar: string }> = {
  top: { label: 'Top', bar: 'inset-x-3 top-1.5 h-1' },
  bottom: { label: 'Bottom', bar: 'inset-x-3 bottom-1.5 h-1' },
  left: { label: 'Left', bar: 'inset-y-2.5 left-1.5 w-1' },
  right: { label: 'Right', bar: 'inset-y-2.5 right-1.5 w-1' },
}

export function NavPositionPicker() {
  const { position, setPosition } = useNavPosition()

  return (
    <div role="radiogroup" aria-label="Navigation position" className="flex gap-1.5">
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
            onClick={() => setPosition(option)}
            className={cn(
              'relative h-9 w-12 cursor-pointer rounded-[9px] border-[1.5px] bg-surface transition-colors',
              selected ? 'border-ink' : 'border-line hover:border-line-strong',
            )}
          >
            <span
              className={cn(
                'absolute rounded-sm transition-colors',
                OPTIONS[option].bar,
                selected ? 'bg-ink' : 'bg-line-strong',
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
