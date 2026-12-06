'use client'

import { LogOut, Monitor, Moon, Play, Square, Sun } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { routes } from '@/config/routes'
import { authClient } from '@/features/auth/client'
import { ListManager } from '@/features/lists/components/list-manager'
import type { ListWithCount } from '@/features/lists/server/queries'
import { NavPositionPicker } from '@/features/navigation/components/nav-position-picker'
import { DesktopNotificationsRow } from '@/features/notifications/components/desktop-notifications-row'
import {
  RING_DURATIONS,
  RING_DURATION_LABELS,
  alarmSettingsStore,
  setAlarmSettings,
} from '@/features/notifications/lib/alarm-settings'
import {
  ALARM_SOUNDS,
  ALARM_SOUND_LABELS,
  previewAlarm,
} from '@/features/notifications/lib/alarm-sound'
import type { WeekStart } from '@/features/preferences/lib/preferences'
import {
  setThemePreference,
  themeStore,
  type ThemePreference,
} from '@/features/preferences/lib/theme'
import { ListDot } from '@/features/tasks/components/list-dot'
import { formatTime } from '@/features/tasks/lib/format'
import type { GroupMode } from '@/features/tasks/types'
import { Button, ChoiceGroup, SelectMenu } from '@/shared/ui'

import { AutoDeleteRow } from './auto-delete-row'
import { SettingRow } from './setting-row'
import { usePreferenceEditor } from './use-preference-editor'

const WEEK_OPTIONS: { value: WeekStart; label: string }[] = [
  { value: 1, label: 'Mon' },
  { value: 0, label: 'Sun' },
  { value: 6, label: 'Sat' },
]

const VIEW_OPTIONS: { value: GroupMode; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

export function GeneralSection({ lists }: { lists: ListWithCount[] }) {
  const [prefs, update] = usePreferenceEditor()

  return (
    <div>
      <SettingRow label="Week starts on">
        <ChoiceGroup
          label="Week starts on"
          options={WEEK_OPTIONS}
          value={prefs.weekStartsOn}
          onChange={(weekStartsOn) => update({ weekStartsOn })}
        />
      </SettingRow>
      <SettingRow label="Group tasks by" hint="How the task list opens">
        <ChoiceGroup
          label="Group tasks by"
          options={VIEW_OPTIONS}
          value={prefs.groupBy}
          onChange={(groupBy) => update({ groupBy })}
        />
      </SettingRow>
      <SettingRow label="Time format">
        <ChoiceGroup
          label="Time format"
          options={[
            { value: '12h', label: '1:30 PM' },
            { value: '24h', label: '13:30' },
          ]}
          value={prefs.timeFormat}
          onChange={(timeFormat) => update({ timeFormat })}
        />
      </SettingRow>
      <SettingRow label="New tasks go to" hint="When you don’t pick a list">
        <SelectMenu
          label="New tasks go to"
          value={prefs.defaultListId}
          onChange={(defaultListId) => update({ defaultListId })}
          options={[
            { value: null, label: 'Inbox' },
            ...lists.map((list) => ({
              value: list.id,
              label: list.name,
              icon: <ListDot color={list.color} />,
            })),
          ]}
        />
      </SettingRow>
      <AutoDeleteRow />
    </div>
  )
}

const THEME_OPTIONS = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const

export function AppearanceSection() {
  const theme = useSyncExternalStore(
    themeStore.subscribe,
    themeStore.getSnapshot,
    themeStore.getServerSnapshot,
  )

  return (
    <div>
      <SettingRow label="Theme" hint="This device">
        <div role="radiogroup" aria-label="Theme" className="flex gap-1.5">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={theme === value}
              onClick={() => setThemePreference(value as ThemePreference)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line px-3.5 text-[13px] font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink aria-checked:border-ink aria-checked:text-ink [&_svg]:size-4"
            >
              <Icon aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </SettingRow>
      <SettingRow label="Navigation" hint="This device · phones keep it at the bottom">
        <NavPositionPicker />
      </SettingRow>
    </div>
  )
}

export function RemindersSection() {
  const [prefs, update] = usePreferenceEditor()
  const [morning, setMorning] = useState(prefs.morningTime)

  return (
    <div>
      <DesktopNotificationsRow />
      <AlarmRows />
      <SettingRow
        label="Morning reminders"
        hint={`All-day tasks remind you at ${formatTime(prefs.morningTime, prefs.timeFormat)}`}
      >
        <input
          type="time"
          aria-label="Morning reminder time"
          value={morning}
          required
          onChange={(event) => setMorning(event.target.value)}
          onBlur={() =>
            morning && morning !== prefs.morningTime && update({ morningTime: morning })
          }
          className="h-8 rounded-full bg-sunken px-3 text-[13px] font-medium text-ink outline-none focus:ring-[1.5px] focus:ring-ink"
        />
      </SettingRow>
    </div>
  )
}

/** How a reminder rings in an open tab — set per device. */
function AlarmRows() {
  const alarm = useSyncExternalStore(
    alarmSettingsStore.subscribe,
    alarmSettingsStore.getSnapshot,
    alarmSettingsStore.getServerSnapshot,
  )
  const stopPreview = useRef<(() => void) | null>(null)
  const [previewing, setPreviewing] = useState(false)

  function togglePreview() {
    stopPreview.current?.()
    stopPreview.current = null
    if (previewing) return setPreviewing(false)
    const stop = previewAlarm(alarm.sound)
    stopPreview.current = stop
    setPreviewing(true)
    setTimeout(() => {
      if (stopPreview.current === stop) setPreviewing(false)
    }, 5000)
  }

  useEffect(() => () => stopPreview.current?.(), [])

  return (
    <>
      <SettingRow label="Alarm sound" hint="Rings while the app is open · this device">
        <div className="flex items-center gap-2">
          {alarm.sound !== 'off' ? (
            <button
              type="button"
              onClick={togglePreview}
              aria-label={previewing ? 'Stop preview' : 'Play preview'}
              title={previewing ? 'Stop' : 'Play'}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-sunken text-ink transition-colors hover:bg-line [&_svg]:size-3.5"
            >
              {previewing ? <Square aria-hidden /> : <Play aria-hidden />}
            </button>
          ) : null}
          <SelectMenu
            label="Alarm sound"
            value={alarm.sound}
            onChange={(sound) => {
              stopPreview.current?.()
              setPreviewing(false)
              setAlarmSettings({ sound })
            }}
            options={ALARM_SOUNDS.map((sound) => ({
              value: sound,
              label: ALARM_SOUND_LABELS[sound],
            }))}
          />
        </div>
      </SettingRow>
      {alarm.sound !== 'off' ? (
        <SettingRow label="Ring for" hint="Or until you snooze, finish or stop it">
          <ChoiceGroup
            label="Ring for"
            options={RING_DURATIONS.map((value) => ({ value, label: RING_DURATION_LABELS[value] }))}
            value={alarm.duration}
            onChange={(duration) => setAlarmSettings({ duration })}
          />
        </SettingRow>
      ) : null}
    </>
  )
}

export function ListsSection({ lists }: { lists: ListWithCount[] }) {
  return <ListManager lists={lists} />
}

export function AccountSection({ name, email }: { name: string; email: string }) {
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)

  async function signOut() {
    setLeaving(true)
    await authClient.signOut()
    router.replace(routes.signIn)
    router.refresh()
  }

  return (
    <div>
      <SettingRow label={name} hint={email}>
        <Button
          variant="secondary"
          size="sm"
          onClick={signOut}
          disabled={leaving}
          className="gap-2 [&_svg]:size-4"
        >
          <LogOut aria-hidden />
          Sign out
        </Button>
      </SettingRow>
    </div>
  )
}
