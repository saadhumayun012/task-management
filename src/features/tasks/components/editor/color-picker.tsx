'use client'

import { Check } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

import { TASK_COLORS, type TaskColor } from '../../types'

const LABELS: Record<TaskColor, string> = {
  rose: 'Rose',
  peach: 'Peach',
  sand: 'Sand',
  mint: 'Mint',
  sky: 'Sky',
  lavender: 'Lavender',
}

type ColorPickerProps = {
  value: TaskColor | null
  onChange: (color: TaskColor | null) => void
}

const SWATCH =
  'relative flex size-6 cursor-pointer items-center justify-center rounded-full ring-1 ring-ink/10 ring-inset transition-transform duration-150 hover:scale-110 aria-checked:scale-110 aria-checked:ring-2 aria-checked:ring-ink/70 [&_svg]:size-3'

/** The card colour, as a row of swatches. The swatches *are* the card colours. */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div role="radiogroup" aria-label="Card colour" className="flex items-center gap-1.5">
      <button
        type="button"
        role="radio"
        aria-checked={value === null}
        aria-label="No colour"
        title="No colour"
        onClick={() => onChange(null)}
        className={cn(SWATCH, 'overflow-hidden bg-surface')}
      >
        {/* A slash: the universal "none". */}
        <span aria-hidden className="absolute h-px w-[140%] rotate-45 bg-ink-subtle/70" />
      </button>
      {TASK_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={LABELS[color]}
          title={LABELS[color]}
          data-card={color}
          onClick={() => onChange(color)}
          className={SWATCH}
        >
          {value === color ? <Check className="text-ink" strokeWidth={2.5} aria-hidden /> : null}
        </button>
      ))}
    </div>
  )
}
