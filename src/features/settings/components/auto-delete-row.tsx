'use client'

import { useState } from 'react'

import { AUTO_DELETE_MAX_DAYS, AUTO_DELETE_PRESETS } from '@/features/preferences/lib/preferences'
import { SelectMenu } from '@/shared/ui'

import { SettingRow } from './setting-row'
import { usePreferenceEditor } from './use-preference-editor'

const PRESET_LABELS: Record<string, string> = {
  null: 'Never',
  30: 'After 1 month',
  60: 'After 2 months',
  90: 'After 3 months',
}

const isPreset = (days: number | null) =>
  (AUTO_DELETE_PRESETS as readonly (number | null)[]).includes(days)

/** Completed tasks move to Trash on their own after the chosen time. */
export function AutoDeleteRow() {
  const [prefs, update] = usePreferenceEditor()
  const [custom, setCustom] = useState(!isPreset(prefs.autoDeleteDays))
  const [draft, setDraft] = useState(String(prefs.autoDeleteDays ?? 45))

  function saveDraft() {
    const days = Number.parseInt(draft, 10)
    if (!Number.isFinite(days) || days < 1 || days > AUTO_DELETE_MAX_DAYS) {
      return setDraft(String(prefs.autoDeleteDays ?? 45))
    }
    if (days !== prefs.autoDeleteDays) update({ autoDeleteDays: days })
  }

  return (
    <SettingRow
      label="Delete completed tasks"
      hint={
        prefs.autoDeleteDays === null
          ? 'Done tasks stay until you delete them'
          : 'Moved to Trash automatically, counted from when you finished them'
      }
    >
      <div className="flex items-center gap-2">
        {custom ? (
          <label className="flex h-8 items-center gap-1.5 rounded-full bg-sunken px-3 text-[13px] text-ink-muted focus-within:ring-[1.5px] focus-within:ring-ink">
            <input
              type="number"
              inputMode="numeric"
              aria-label="Days after completion"
              min={1}
              max={AUTO_DELETE_MAX_DAYS}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={saveDraft}
              onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              className="h-8 w-9 [appearance:textfield] bg-transparent text-right font-medium text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            days
          </label>
        ) : null}
        <SelectMenu<number | null | 'custom'>
          label="Delete completed tasks"
          value={custom ? 'custom' : prefs.autoDeleteDays}
          onChange={(choice) => {
            if (choice === 'custom') {
              setCustom(true)
              const days = Number.parseInt(draft, 10) || 45
              setDraft(String(days))
              update({ autoDeleteDays: days })
              return
            }
            setCustom(false)
            update({ autoDeleteDays: choice })
          }}
          options={[
            ...AUTO_DELETE_PRESETS.map((days) => ({
              value: days,
              label: PRESET_LABELS[String(days)] ?? `${days} days`,
            })),
            { value: 'custom' as const, label: 'Custom' },
          ]}
        />
      </div>
    </SettingRow>
  )
}
