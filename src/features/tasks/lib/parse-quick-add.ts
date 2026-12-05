import { addDays, addWeeks, format, getDay, parseISO, setDate, setMonth } from 'date-fns'

import type { IsoDate, ListSummary, Priority, WallTime } from '../types'

export type QuickAddToken = {
  kind: 'date' | 'time' | 'list' | 'priority'
  /** The exact text that was recognised, as typed. */
  text: string
}

export type ParsedQuickAdd = {
  title: string
  dueDate: IsoDate | null
  dueTime: WallTime | null
  listId: string | null
  priority: Priority
  tokens: QuickAddToken[]
}

type Context = {
  today: IsoDate
  lists: readonly Pick<ListSummary, 'id' | 'name'>[]
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
}

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
}

const PRIORITY_ALIASES: Record<string, Priority> = {
  high: 'high',
  h: 'high',
  '1': 'high',
  medium: 'medium',
  med: 'medium',
  m: 'medium',
  '2': 'medium',
  low: 'low',
  l: 'low',
  '3': 'low',
}

const WEEKDAY_NAMES = Object.keys(WEEKDAYS).join('|')
const MONTH_NAMES = Object.keys(MONTHS).join('|')

/** Every pattern is anchored on word edges so "Call mom" never becomes Monday. */
const B = '(?<=^|\\s)'
const E = '(?=\\s|$|[,.])'

const toIso = (date: Date) => format(date, 'yyyy-MM-dd')
const pad = (n: number) => String(n).padStart(2, '0')
const compact = (value: string) => value.toLowerCase().replace(/[\s_-]+/g, '')

/** A day/month with no year means its next occurrence, never the past. */
function nextOccurrence(today: Date, month: number, day: number) {
  let date = setDate(setMonth(today, month), day)
  if (date.getMonth() !== month) return null // e.g. 31 Feb
  if (date < today) date = setDate(setMonth(new Date(today.getFullYear() + 1, 0, 1), month), day)
  return date
}

type Rule = {
  kind: QuickAddToken['kind']
  pattern: RegExp
  apply: (match: RegExpExecArray, state: ParsedQuickAdd, ctx: Context & { now: Date }) => boolean
}

const rules: Rule[] = [
  {
    kind: 'list',
    pattern: new RegExp(`${B}#([\\p{L}\\p{N}_-]+)${E}`, 'iu'),
    apply: (m, state, { lists }) => {
      const wanted = compact(m[1]!)
      const list =
        lists.find((l) => compact(l.name) === wanted) ??
        lists.find((l) => compact(l.name).startsWith(wanted))
      if (!list) return false
      state.listId = list.id
      return true
    },
  },
  {
    kind: 'priority',
    pattern: new RegExp(`${B}!(high|medium|med|low|h|m|l|1|2|3)${E}`, 'i'),
    apply: (m, state) => {
      state.priority = PRIORITY_ALIASES[m[1]!.toLowerCase()]!
      return true
    },
  },
  {
    kind: 'time',
    pattern: new RegExp(`${B}(?:at\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)${E}`, 'i'),
    apply: (m, state) => {
      let hours = Number(m[1])
      const minutes = Number(m[2] ?? 0)
      if (hours < 1 || hours > 12 || minutes > 59) return false
      const pm = m[3]!.toLowerCase() === 'pm'
      if (hours === 12) hours = pm ? 12 : 0
      else if (pm) hours += 12
      state.dueTime = `${pad(hours)}:${pad(minutes)}`
      return true
    },
  },
  {
    kind: 'time',
    pattern: new RegExp(`${B}(?:at\\s+)?([01]?\\d|2[0-3]):([0-5]\\d)${E}`),
    apply: (m, state) => {
      state.dueTime = `${pad(Number(m[1]))}:${m[2]}`
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}(today|tod|tonight)${E}`, 'i'),
    apply: (_m, state, { now }) => {
      state.dueDate = toIso(now)
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}(tomorrow|tmrw|tmr)${E}`, 'i'),
    apply: (_m, state, { now }) => {
      state.dueDate = toIso(addDays(now, 1))
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}next\\s+week${E}`, 'i'),
    apply: (_m, state, { now }) => {
      // Monday of next week.
      const daysToMonday = (8 - getDay(now)) % 7 || 7
      state.dueDate = toIso(addDays(now, daysToMonday))
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}in\\s+(\\d{1,3})\\s+(days?|weeks?)${E}`, 'i'),
    apply: (m, state, { now }) => {
      const n = Number(m[1])
      state.dueDate = toIso(
        m[2]!.toLowerCase().startsWith('week') ? addWeeks(now, n) : addDays(now, n),
      )
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}(?:(next|on)\\s+)?(${WEEKDAY_NAMES})${E}`, 'i'),
    apply: (m, state, { now }) => {
      const target = WEEKDAYS[m[2]!.toLowerCase()]!
      let diff = (target - getDay(now) + 7) % 7
      if (m[1]?.toLowerCase() === 'next' && diff === 0) diff = 7
      state.dueDate = toIso(addDays(now, diff))
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}(\\d{1,2})\\s+(${MONTH_NAMES})${E}`, 'i'),
    apply: (m, state, { now }) => {
      const date = nextOccurrence(now, MONTHS[m[2]!.toLowerCase()]!, Number(m[1]))
      if (!date) return false
      state.dueDate = toIso(date)
      return true
    },
  },
  {
    kind: 'date',
    pattern: new RegExp(`${B}(${MONTH_NAMES})\\s+(\\d{1,2})${E}`, 'i'),
    apply: (m, state, { now }) => {
      const date = nextOccurrence(now, MONTHS[m[1]!.toLowerCase()]!, Number(m[2]))
      if (!date) return false
      state.dueDate = toIso(date)
      return true
    },
  },
]

/**
 * Read a one-line task like
 *   "Pay electricity bill sunday 5pm #personal !high"
 * into structured fields. Recognised fragments are removed from the title
 * and reported as tokens so the UI can show what was understood.
 * Each kind is taken once: the first date wins, later ones stay in the title.
 */
export function parseQuickAdd(input: string, context: Context): ParsedQuickAdd {
  const now = parseISO(context.today)
  const state: ParsedQuickAdd = {
    title: input,
    dueDate: null,
    dueTime: null,
    listId: null,
    priority: 'none',
    tokens: [],
  }
  const taken = new Set<QuickAddToken['kind']>()
  let text = input

  for (const rule of rules) {
    if (taken.has(rule.kind)) continue
    const match = rule.pattern.exec(text)
    if (!match) continue
    if (!rule.apply(match, state, { ...context, now })) continue

    taken.add(rule.kind)
    state.tokens.push({ kind: rule.kind, text: match[0].trim() })
    text = text.slice(0, match.index) + text.slice(match.index + match[0].length)
  }

  // A time alone means today.
  if (state.dueTime && !state.dueDate) state.dueDate = context.today

  state.title = text.replace(/\s{2,}/g, ' ').trim()
  return state
}
