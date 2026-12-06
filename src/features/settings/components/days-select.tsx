'use client'

import { useState } from 'react'

import { SelectMenu } from '@/shared/ui'

type DaysSelectProps<P extends number | null> = {
  label: string
  value: number | null
  presets: readonly P[]
  presetLabel: (days: P) => string
  /** Custom accepts 1 to this many days. */
  max: number
  /** Where Custom starts when the value isn't a number yet. */
  customStart: number
  onChange: (days: number | P) => void
}

/** A few common periods, or "Custom" with your own number of days. */
export function DaysSelect<P extends number | null>({
  label,
  value,
  presets,
  presetLabel,
  max,
  customStart,
  onChange,
}: DaysSelectProps<P>) {
  const isPreset = (presets as readonly (number | null)[]).includes(value)
  const [custom, setCustom] = useState(!isPreset)
  const [draft, setDraft] = useState(String(value ?? customStart))

  function saveDraft() {
    const days = Number.parseInt(draft, 10)
    if (!Number.isFinite(days) || days < 1 || days > max) {
      return setDraft(String(value ?? customStart))
    }
    if (days !== value) onChange(days)
  }

  return (
    <div className="flex items-center gap-2">
      {custom ? (
        <label className="flex h-8 items-center gap-1.5 rounded-full bg-sunken px-3 text-[13px] text-ink-muted focus-within:ring-[1.5px] focus-within:ring-ink">
          <input
            type="number"
            inputMode="numeric"
            aria-label={`${label}, days`}
            min={1}
            max={max}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={saveDraft}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            className="h-8 w-9 [appearance:textfield] bg-transparent text-right font-medium text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          days
        </label>
      ) : null}
      <SelectMenu<P | 'custom'>
        label={label}
        value={custom ? 'custom' : (value as P)}
        onChange={(choice) => {
          if (choice === 'custom') {
            setCustom(true)
            const days = Number.parseInt(draft, 10) || customStart
            setDraft(String(days))
            onChange(days)
            return
          }
          setCustom(false)
          setDraft(String(choice ?? customStart))
          onChange(choice)
        }}
        options={[
          ...presets.map((days) => ({ value: days, label: presetLabel(days) })),
          { value: 'custom' as const, label: 'Custom' },
        ]}
      />
    </div>
  )
}
