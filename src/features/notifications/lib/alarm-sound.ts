/**
 * The reminder alarm, synthesised with Web Audio — no audio files to ship,
 * and it keeps ringing (getting a little louder) until it's stopped or
 * its time is up.
 */

export const ALARM_SOUNDS = ['chime', 'beep', 'bell', 'off'] as const
export type AlarmSound = (typeof ALARM_SOUNDS)[number]

export const ALARM_SOUND_LABELS: Record<AlarmSound, string> = {
  chime: 'Chime',
  beep: 'Alarm clock',
  bell: 'Bell',
  off: 'Silent',
}

type Note = { at: number; freq: number; length: number; type: OscillatorType; gain: number }

/** One cycle of each sound, repeated every `every` seconds. */
const PATTERNS: Record<Exclude<AlarmSound, 'off'>, { every: number; notes: Note[] }> = {
  // Two soft rising tones — noticeable, not stressful.
  chime: {
    every: 2,
    notes: [
      { at: 0, freq: 880, length: 0.9, type: 'sine', gain: 0.5 },
      { at: 0.22, freq: 1318.5, length: 1.2, type: 'sine', gain: 0.45 },
    ],
  },
  // The classic bedside "beep-beep-beep-beep".
  beep: {
    every: 1.2,
    notes: [0, 0.16, 0.32, 0.48].map((at) => ({
      at,
      freq: 1046.5,
      length: 0.1,
      type: 'square' as const,
      gain: 0.18,
    })),
  },
  // A struck bell: a fundamental and its overtones, long decay.
  bell: {
    every: 2.6,
    notes: [
      { at: 0, freq: 659.3, length: 2.4, type: 'sine', gain: 0.5 },
      { at: 0, freq: 1318.5, length: 1.6, type: 'sine', gain: 0.22 },
      { at: 0, freq: 1977.8, length: 1, type: 'sine', gain: 0.12 },
    ],
  },
}

let context: AudioContext | null = null

/**
 * Browsers only allow sound after the user has interacted with the page.
 * Call this from any click/keypress; once unlocked, alarms can ring later.
 */
export function unlockAudio() {
  if (typeof window === 'undefined') return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
}

export function isAudioUnlocked() {
  return context?.state === 'running'
}

function playNote(ctx: AudioContext, out: AudioNode, note: Note, start: number) {
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = note.type
  osc.frequency.value = note.freq
  const t = start + note.at
  // Quick attack, smooth exponential release — no clicks.
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(note.gain, t + 0.015)
  env.gain.exponentialRampToValueAtTime(0.0001, t + note.length)
  osc.connect(env).connect(out)
  osc.start(t)
  osc.stop(t + note.length + 0.05)
}

/** Schedule this far ahead, topped up on a timer — robust to timer throttling. */
const LOOKAHEAD_S = 8

/**
 * Ring until `stop()` or `durationS` passes. Volume eases from gentle to
 * firm over the first ~20 s, like a good alarm clock.
 */
export function startAlarm(sound: AlarmSound, durationS: number): () => void {
  if (sound === 'off') return () => {}
  unlockAudio()
  const ctx = context!
  const pattern = PATTERNS[sound]

  const master = ctx.createGain()
  master.connect(ctx.destination)
  const begin = ctx.currentTime + 0.05
  const end = begin + durationS
  master.gain.setValueAtTime(0.45, begin)
  master.gain.linearRampToValueAtTime(1, begin + Math.min(20, durationS))

  let next = begin
  const fill = () => {
    const horizon = Math.min(ctx.currentTime + LOOKAHEAD_S, end)
    while (next < horizon) {
      for (const note of pattern.notes) playNote(ctx, master, note, next)
      next += pattern.every
    }
  }
  fill()
  const timer = setInterval(fill, 2000)
  const finish = setTimeout(stop, durationS * 1000 + 500)

  function stop() {
    clearInterval(timer)
    clearTimeout(finish)
    // Fade out instead of cutting off.
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(master.gain.value, now)
    master.gain.linearRampToValueAtTime(0, now + 0.25)
    setTimeout(() => master.disconnect(), 400)
  }
  return stop
}

/** Play a few seconds, for the "Test" button in Settings. */
export function previewAlarm(sound: AlarmSound) {
  return startAlarm(sound, sound === 'bell' ? 5 : 4)
}
