'use client'

import { useState, type KeyboardEvent } from 'react'

import { cn } from '@/shared/lib/cn'

/** Shared by the editor and the composer so both titles look identical. */
export const TITLE_INPUT_CLASS =
  'w-full resize-none bg-transparent text-[24px] leading-[1.3] font-semibold tracking-[-0.02em] text-ink outline-none [field-sizing:content] placeholder:text-ink-subtle'

type TitleFieldProps = {
  value: string
  onCommit: (value: string) => void
  className?: string
}

/**
 * The task title as plain, editable text: no box until you focus it.
 * Grows with its content; Enter commits instead of adding a newline.
 */
export function TitleField({ value, onCommit, className }: TitleFieldProps) {
  const [draft, setDraft] = useState(value)

  function commit() {
    const next = draft.replace(/\s+/g, ' ').trim()
    if (!next) {
      setDraft(value) // never save an empty title — fall back to the last good one
      return
    }
    if (next !== value) onCommit(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.blur() // blur commits
    }
  }

  return (
    <textarea
      aria-label="Title"
      value={draft}
      rows={1}
      placeholder="What needs doing?"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={onKeyDown}
      className={cn(TITLE_INPUT_CLASS, className)}
    />
  )
}
