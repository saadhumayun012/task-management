'use client'

import { ChevronsUpDown, Eye, EyeOff, LogOut, Monitor, Moon, Play, Square, Sun } from 'lucide-react'
import Link from 'next/link'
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
import { useTour } from '@/features/tour/components/tour-provider'
import {
  TASK_DETAILS,
  type GroupMode,
  type TaskDetailKey,
  type TaskLayout,
} from '@/features/tasks/types'
import { Button, ChoiceGroup, Popover, SelectMenu, TimePicker } from '@/shared/ui'

import { AutoDeleteRow, TrashRetentionRow } from './retention-rows'
import { SettingRow } from './setting-row'
import { usePreferenceEditor } from './use-preference-editor'

const WEEK_OPTIONS: { value: WeekStart; label: string }[] = [
  { value: 1, label: 'Mon' },
  { value: 0, label: 'Sun' },
  { value: 6, label: 'Sat' },
]

const GROUP_OPTIONS: { value: GroupMode; label: string }[] = [
  { value: 'none', label: 'No grouping' },
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'list', label: 'List' },
  { value: 'priority', label: 'Priority' },
]

const LAYOUT_OPTIONS: { value: TaskLayout; label: string }[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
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
      <SettingRow label="Default layout" hint="How the task page opens">
        <ChoiceGroup
          label="Default layout"
          options={LAYOUT_OPTIONS}
          value={prefs.defaultLayout}
          onChange={(defaultLayout) => update({ defaultLayout })}
        />
      </SettingRow>
      <SettingRow label="Group tasks by" hint="Until you pick another on the page">
        <SelectMenu
          label="Group tasks by"
          value={prefs.groupBy}
          onChange={(groupBy) => update({ groupBy })}
          options={GROUP_OPTIONS}
        />
      </SettingRow>
      <SettingRow label="Time format">
        <ChoiceGroup
          label="Time format"
          options={[
            { value: '12h', label: '12-hour' },
            { value: '24h', label: '24-hour' },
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
      <TourRow />
    </div>
  )
}

/** Runs the welcome tour again, on the task page. */
function TourRow() {
  const tour = useTour()

  return (
    <SettingRow label="Tour" hint="A quick walk through the buttons">
      <Button variant="secondary" size="sm" onClick={tour.start}>
        Start tour
      </Button>
    </SettingRow>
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
      <TaskDetailsRow />
    </div>
  )
}

const TASK_DETAIL_LABELS: Record<TaskDetailKey, string> = {
  list: 'List',
  date: 'Due date',
  priority: 'Priority',
  reminder: 'Reminder',
  notes: 'Notes',
}

/** Which details show under a task's title, in rows and cards. */
function TaskDetailsRow() {
  const [prefs, update] = usePreferenceEditor()
  const hidden = prefs.hiddenTaskDetails

  return (
    <SettingRow label="Show on tasks" hint="Details under each task's title">
      <div role="group" aria-label="Show on tasks" className="flex flex-wrap gap-1.5">
        {TASK_DETAILS.map((key) => {
          const visible = !hidden.includes(key)
          return (
            <button
              key={key}
              type="button"
              aria-pressed={visible}
              onClick={() =>
                update({
                  hiddenTaskDetails: visible
                    ? [...hidden, key]
                    : hidden.filter((other) => other !== key),
                })
              }
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-line px-3 text-[13px] font-medium text-ink-subtle transition-colors hover:border-line-strong hover:text-ink aria-pressed:border-ink aria-pressed:text-ink [&_svg]:size-3.5"
            >
              {visible ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
              {TASK_DETAIL_LABELS[key]}
            </button>
          )
        })}
      </div>
    </SettingRow>
  )
}

export function RemindersSection() {
  const [prefs, update] = usePreferenceEditor()

  return (
    <div>
      <DesktopNotificationsRow />
      <AlarmRows />
      <SettingRow
        label="Morning reminders"
        hint={`All-day tasks remind you at ${formatTime(prefs.morningTime, prefs.timeFormat)}`}
      >
        <MorningTimeMenu
          value={prefs.morningTime}
          hour12={prefs.timeFormat === '12h'}
          onChange={(morningTime) => update({ morningTime })}
        />
      </SettingRow>
    </div>
  )
}

type MorningTimeMenuProps = {
  value: string
  hour12: boolean
  onChange: (value: string) => void
}

/** The same time picker as a task's, behind a settings-style button. */
function MorningTimeMenu({ value, hour12, onChange }: MorningTimeMenuProps) {
  const [draft, setDraft] = useState(value)
  const label = formatTime(value, hour12 ? '12h' : '24h')

  return (
    <Popover
      label="Morning reminder time"
      align="end"
      className="w-64"
      trigger={(props) => (
        <button
          {...props}
          onClick={() => {
            setDraft(value) // each opening starts from the saved time
            props.onClick()
          }}
          type="button"
          aria-label={`Morning reminder time: ${label}`}
          className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full bg-sunken pr-2.5 pl-3 text-[13px] font-medium text-ink tabular-nums transition-colors hover:bg-line aria-expanded:bg-line"
        >
          {label}
          <ChevronsUpDown className="size-3.5 text-ink-subtle" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div className="flex flex-col gap-2">
          <TimePicker value={draft} onChange={setDraft} hour12={hour12} label="Time">
            <span className="text-[13px] text-ink-muted">At</span>
          </TimePicker>
          <button
            type="button"
            onClick={() => {
              if (draft !== value) onChange(draft)
              close()
            }}
            className="h-9 cursor-pointer rounded-lg bg-ink text-[13px] font-medium text-ink-inverse transition-colors hover:bg-ink/85"
          >
            Done
          </button>
        </div>
      )}
    </Popover>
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
  const [leaving, setLeaving] = useState(false)

  async function signOut() {
    setLeaving(true)
    await authClient.signOut()
    // A full page load, not a client navigation: Next keeps old pages' state
    // around, which left the sign-in form filled in, this button stuck on
    // "leaving" and Settings on this tab for whoever signs in next.
    window.location.assign(routes.signIn)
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

/** Where deleted and finished tasks go, and for how long. */
export function TrashSection() {
  return (
    <div>
      <AutoDeleteRow />
      <TrashRetentionRow />
      <SettingRow label="Trash" hint="Restore deleted tasks, or remove them now">
        <Link
          href={routes.trash}
          scroll={false}
          className="inline-flex h-8 items-center rounded-full bg-sunken px-3 text-[13px] font-medium text-ink transition-colors hover:bg-line"
        >
          Open Trash
        </Link>
      </SettingRow>
    </div>
  )
}
