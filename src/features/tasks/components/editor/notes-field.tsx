'use client'

import { useEffect, useRef, useState } from 'react'

const SAVE_DELAY_MS = 800

export const NOTES_INPUT_CLASS =
  'min-h-12 w-full resize-none bg-transparent text-[15px] leading-relaxed text-ink outline-none [field-sizing:content] placeholder:text-ink-subtle'

type NotesFieldProps = {
  value: string | null
  onCommit: (value: string | null) => void
}

/** Free-form notes. Saves a moment after you stop typing, and on blur. */
export function NotesField({ value, onCommit }: NotesFieldProps) {
  const [draft, setDraft] = useState(value ?? '')
  const saved = useRef(value ?? '')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function flush(next: string) {
    clearTimeout(timer.current)
    if (next === saved.current) return
    saved.current = next
    onCommit(next.trim() === '' ? null : next)
  }

  // Don't lose the last keystrokes if the editor closes mid-pause.
  const latest = useRef({ draft, flush })
  useEffect(() => {
    latest.current = { draft, flush }
  })
  useEffect(() => () => latest.current.flush(latest.current.draft), [])

  return (
    <textarea
      aria-label="Notes"
      value={draft}
      placeholder="Notes"
      rows={2}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => flush(next), SAVE_DELAY_MS)
      }}
      onBlur={() => flush(draft)}
      className={NOTES_INPUT_CLASS}
    />
  )
}
