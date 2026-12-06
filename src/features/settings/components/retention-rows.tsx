'use client'

import {
  AUTO_DELETE_MAX_DAYS,
  AUTO_DELETE_PRESETS,
  TRASH_RETENTION_MAX_DAYS,
  TRASH_RETENTION_PRESETS,
} from '@/features/preferences/lib/preferences'

import { DaysSelect } from './days-select'
import { SettingRow } from './setting-row'
import { usePreferenceEditor } from './use-preference-editor'

const MONTHS: Record<number, string> = {
  30: 'After 1 month',
  60: 'After 2 months',
  90: 'After 3 months',
}

/** Completed tasks move to Trash on their own after the chosen time. */
export function AutoDeleteRow() {
  const [prefs, update] = usePreferenceEditor()

  return (
    <SettingRow
      label="Delete completed tasks"
      hint={
        prefs.autoDeleteDays === null
          ? 'Done tasks stay until you delete them'
          : 'Moved to Trash automatically, counted from when you finished them'
      }
    >
      <DaysSelect
        label="Delete completed tasks"
        value={prefs.autoDeleteDays}
        presets={AUTO_DELETE_PRESETS}
        presetLabel={(days) => (days === null ? 'Never' : (MONTHS[days] ?? `${days} days`))}
        max={AUTO_DELETE_MAX_DAYS}
        customStart={45}
        onChange={(autoDeleteDays) => update({ autoDeleteDays })}
      />
    </SettingRow>
  )
}

/** How long deleted tasks wait in Trash before they're gone for good. */
export function TrashRetentionRow() {
  const [prefs, update] = usePreferenceEditor()
  const days = prefs.trashRetentionDays

  return (
    <SettingRow
      label="Empty Trash after"
      hint={`Deleted tasks are removed for good after ${days} ${days === 1 ? 'day' : 'days'}`}
    >
      <DaysSelect
        label="Empty Trash after"
        value={days}
        presets={TRASH_RETENTION_PRESETS}
        presetLabel={(preset) => `${preset} days`}
        max={TRASH_RETENTION_MAX_DAYS}
        customStart={20}
        onChange={(trashRetentionDays) => update({ trashRetentionDays })}
      />
    </SettingRow>
  )
}
