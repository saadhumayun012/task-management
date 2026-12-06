'use client'

import { Search, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Fragment,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import { routes } from '@/config/routes'
import { TaskMeta } from '@/features/tasks/components/task-meta'
import type { TaskItem } from '@/features/tasks/types'
import { cn } from '@/shared/lib/cn'
import { IconButton, useCloseRoute } from '@/shared/ui'

import type { SearchResponse, SearchResult, SearchStatus } from '../types'

/** Wait this long after the last keystroke before asking the server. */
const DEBOUNCE_MS = 150

const GROUPS: { status: SearchStatus; label: string }[] = [
  { status: 'open', label: 'Open' },
  { status: 'done', label: 'Done' },
  { status: 'trash', label: 'Trash' },
]

/** Answers already fetched while the panel is open: going back costs nothing. */
const cache = new Map<string, SearchResponse>()
const normalise = (query: string) => query.trim().replace(/\s+/g, ' ')

/** Find tasks by a word in their title. */
export function SearchPanel() {
  const router = useRouter()
  const close = useCloseRoute()
  const listboxId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const inflight = useRef<AbortController>(undefined)

  const [query, setQuery] = useState('')
  const [response, setResponse] = useState<SearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)

  function run(raw: string) {
    const key = normalise(raw)
    inflight.current?.abort()
    setFailed(false)
    if (!key) {
      setResponse(null)
      setLoading(false)
      return
    }
    const hit = cache.get(key)
    if (hit) {
      setResponse(hit)
      setActive(0)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    inflight.current = controller
    setLoading(true)
    fetch(`/api/search?q=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<SearchResponse>
      })
      .then((data) => {
        cache.set(key, data)
        setResponse(data)
        setActive(0)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
      .finally(() => {
        if (inflight.current === controller) setLoading(false)
      })
  }

  function change(next: string, { now = false } = {}) {
    setQuery(next)
    // Keep the search in the URL (back button, bookmarks) without a server render.
    const url = new URL(window.location.href)
    if (normalise(next)) url.searchParams.set('q', normalise(next))
    else url.searchParams.delete('q')
    window.history.replaceState(window.history.state, '', url)

    clearTimeout(timer.current)
    if (now) run(next)
    else timer.current = setTimeout(() => run(next), DEBOUNCE_MS)
  }

  // Shown again (closed routes stay mounted, hidden): start from the URL, fresh results.
  const onShow = useEffectEvent(() => {
    cache.clear()
    const initial = new URL(window.location.href).searchParams.get('q') ?? ''
    setQuery(initial)
    run(initial)
    inputRef.current?.focus()
  })
  const onHide = useEffectEvent(() => {
    clearTimeout(timer.current)
    inflight.current?.abort()
    setQuery('')
    setResponse(null)
    setActive(0)
  })
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to the URL the moment it's shown, before paint
    onShow()
    return () => onHide()
  }, [])

  const results = response?.results ?? []
  // Display order (grouped) is also the arrow-key order.
  const ordered = GROUPS.flatMap(({ status }) => results.filter((r) => r.status === status))
  const words = [...new Set(normalise(query).toLowerCase().split(' ').filter(Boolean))]

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (ordered.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = (active + step + ordered.length) % ordered.length
      setActive(next)
      document.getElementById(optionId(listboxId, next))?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = ordered[active]
      if (target) router.push(resultHref(target), { scroll: false })
    }
  }

  return (
    <section aria-label="Search" className="flex h-[min(560px,85dvh)] flex-col">
      <header className="flex items-center gap-2 border-b border-line/70 px-5 py-3 max-sm:px-4">
        <Search className="size-[18px] shrink-0 text-ink-subtle" aria-hidden />
        <input
          ref={inputRef}
          data-autofocus
          data-tour="search-input"
          type="search"
          role="combobox"
          aria-label="Search tasks"
          aria-expanded={ordered.length > 0}
          aria-controls={listboxId}
          aria-activedescendant={ordered.length > 0 ? optionId(listboxId, active) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          placeholder="Search tasks"
          value={query}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-10 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              change('', { now: true })
              inputRef.current?.focus()
            }}
            className="h-7 cursor-pointer rounded-full px-2.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            Clear
          </button>
        ) : null}
        <IconButton label="Close" onClick={close} className="-mr-2">
          <X aria-hidden />
        </IconButton>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
        {!normalise(query) ? (
          <Message>Type a word from a task&apos;s title.</Message>
        ) : failed ? (
          <Message>Search failed. Check your connection and try again.</Message>
        ) : response && results.length === 0 && !loading ? (
          <Message>No tasks match.</Message>
        ) : (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Results"
            aria-busy={loading}
            className={cn('transition-opacity', loading && response && 'opacity-60')}
          >
            {GROUPS.map(({ status, label }) => {
              const group = results.filter((r) => r.status === status)
              if (group.length === 0) return null
              return (
                <Fragment key={status}>
                  <h3 className="flex items-baseline gap-2 px-2 pt-3 pb-1 text-xs font-semibold text-ink-muted">
                    {label}
                    <span className="font-normal text-ink-subtle">{group.length}</span>
                  </h3>
                  {group.map((result) => {
                    const index = ordered.indexOf(result)
                    return (
                      <ResultRow
                        key={result.id}
                        id={optionId(listboxId, index)}
                        result={result}
                        today={response!.today}
                        words={words}
                        selected={index === active}
                        onHover={() => setActive(index)}
                      />
                    )
                  })}
                </Fragment>
              )
            })}
          </div>
        )}
      </div>

      {response && results.length > 0 ? (
        <footer className="border-t border-line/70 px-5 py-2 text-right text-[11px] text-ink-subtle tabular-nums">
          {results.length} {results.length === 1 ? 'result' : 'results'} · {response.tookMs} ms
        </footer>
      ) : null}
    </section>
  )
}

const optionId = (listboxId: string, index: number) => `${listboxId}-${index}`

/** Trashed tasks can't be opened; Trash is where they're restored. */
const resultHref = (result: SearchResult) =>
  result.status === 'trash' ? routes.trash : routes.task(result.id)

type ResultRowProps = {
  id: string
  result: SearchResult
  today: string
  words: string[]
  selected: boolean
  onHover: () => void
}

function ResultRow({ id, result, today, words, selected, onHover }: ResultRowProps) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={selected}
      href={resultHref(result)}
      scroll={false}
      onMouseEnter={onHover}
      className={cn(
        'flex flex-col gap-1 rounded-xl px-3 py-2.5 outline-none',
        selected && 'bg-hover',
      )}
    >
      <span
        className={cn(
          'truncate text-[15px]',
          result.status === 'open'
            ? 'text-ink'
            : 'text-ink-muted line-through decoration-ink-subtle/50',
        )}
      >
        <Highlight text={result.title} words={words} />
      </span>
      <TaskMeta task={asTaskItem(result)} today={today} withDate />
    </Link>
  )
}

/** Search results reuse the task pills; they only need these fields. */
function asTaskItem(result: SearchResult): TaskItem {
  return {
    id: result.id,
    title: result.title,
    priority: result.priority,
    color: null,
    dueDate: result.dueDate,
    dueTime: result.dueTime,
    recurrence: null,
    completedAt: result.status === 'open' ? null : 'done',
    completedOn: null,
    list: result.list,
    remindAt: result.remindAt,
    notes: null,
  }
}

function Highlight({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return text
  const pattern = new RegExp(
    `(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'gi',
  )
  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="rounded-[3px] bg-ink/10 text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

function Message({ children }: { children: ReactNode }) {
  return <p className="px-3 pt-10 text-center text-[13px] text-ink-muted">{children}</p>
}
