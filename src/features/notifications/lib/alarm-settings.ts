import { ALARM_SOUNDS, type AlarmSound } from './alarm-sound'

/**
 * How the alarm sounds on *this* device (a desk PC can ring loudly while a
 * laptop stays silent). Stored in localStorage, read via useSyncExternalStore.
 */

export const RING_DURATIONS = [30, 60, 180, 600] as const
export type RingDuration = (typeof RING_DURATIONS)[number]

export const RING_DURATION_LABELS: Record<RingDuration, string> = {
  30: '30 sec',
  60: '1 min',
  180: '3 min',
  600: 'Until stopped',
}

export type AlarmSettings = {
  sound: AlarmSound
  duration: RingDuration
  /** Also show a desktop notification (needs the browser's permission). */
  notify: boolean
}

const KEY = 'alarm-settings'
const EVENT = 'alarm-settings-change'
const DEFAULTS: AlarmSettings = { sound: 'chime', duration: 60, notify: true }

let cachedRaw: string | null = null
let cached: AlarmSettings = DEFAULTS

function read(): AlarmSettings {
  const raw = localStorage.getItem(KEY)
  if (raw === cachedRaw) return cached // same object while unchanged
  cachedRaw = raw
  try {
    const value = JSON.parse(raw ?? '{}') as Partial<AlarmSettings>
    cached = {
      sound: ALARM_SOUNDS.includes(value.sound!) ? value.sound! : DEFAULTS.sound,
      duration: RING_DURATIONS.includes(value.duration!) ? value.duration! : DEFAULTS.duration,
      notify: typeof value.notify === 'boolean' ? value.notify : DEFAULTS.notify,
    }
  } catch {
    cached = DEFAULTS
  }
  return cached
}

export const alarmSettingsStore = {
  subscribe(listener: () => void) {
    window.addEventListener(EVENT, listener)
    window.addEventListener('storage', listener) // other tabs
    return () => {
      window.removeEventListener(EVENT, listener)
      window.removeEventListener('storage', listener)
    }
  },
  getSnapshot: read,
  getServerSnapshot: () => DEFAULTS,
}

export function getAlarmSettings() {
  return read()
}

export function setAlarmSettings(patch: Partial<AlarmSettings>) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch }))
  window.dispatchEvent(new Event(EVENT))
}
