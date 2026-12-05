'use client'

import { X } from 'lucide-react'
import { useState, useTransition } from 'react'

import { toast } from '@/shared/lib/toast'
import { Button, IconButton, Kbd, useCloseRoute } from '@/shared/ui'

import { createTask } from '../../server/actions'
import type { IsoDate, ListSummary, Reminder, TaskFields } from '../../types'
import { NOTES_INPUT_CLASS } from './notes-field'
import { PropertyPills } from './property-pills'
import { TITLE_INPUT_CLASS } from './title-field'

type TaskComposerProps = {
  lists: ListSummary[]
  today: IsoDate
}

const EMPTY: TaskFields = {
  title: '',
  notes: null,
  listId: null,
  priority: 'none',
  dueDate: null,
  dueTime: null,
}

/** Create a task with everything set up front. Title first; the rest is optional. */
export function TaskComposer({ lists, today }: TaskComposerProps) {
  const close = useCloseRoute()
  const [fields, setFields] = useState<TaskFields>(EMPTY)
  const [reminder, setReminder] = useState<Reminder | null>(null)
  const [pending, startTransition] = useTransition()
  const canSubmit = fields.title.trim().length > 0 && !pending

  function update(patch: Partial<TaskFields>) {
    setFields((current) => ({ ...current, ...patch }))
    if (patch.dueDate === null && reminder?.kind === 'before') setReminder(null)
  }

  function submit() {
    if (!canSubmit) return
    startTransition(async () => {
      const result = await createTask({ id: crypto.randomUUID(), ...fields, reminder })
      if (!result.ok) {
        toast({ message: result.error, tone: 'danger' })
        return
      }
      close()
    })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex flex-col"
    >
      <div className="flex flex-col gap-5 px-7 pt-7 pb-6 max-sm:px-5">
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className="mt-[7px] size-5 shrink-0 rounded-full border-[1.5px] border-dashed border-line-strong"
          />
          <textarea
            aria-label="Title"
            autoFocus
            rows={1}
            value={fields.title}
            placeholder="What needs doing?"
            onChange={(event) => update({ title: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
            }}
            className={TITLE_INPUT_CLASS}
          />
          <IconButton label="Close" onClick={close} className="-mt-1 -mr-2 shrink-0">
            <X aria-hidden />
          </IconButton>
        </div>

        <div className="flex flex-col gap-5 pl-9">
          <PropertyPills
            fields={fields}
            lists={lists}
            today={today}
            onChange={update}
            reminder={reminder}
            onReminderChange={setReminder}
          />
          <textarea
            aria-label="Notes"
            rows={2}
            value={fields.notes ?? ''}
            placeholder="Notes"
            onChange={(event) => update({ notes: event.target.value || null })}
            className={NOTES_INPUT_CLASS}
          />
        </div>
      </div>

      <footer className="flex items-center gap-3 border-t border-line/70 py-3 pr-4 pl-16 text-xs text-ink-muted max-sm:pl-14">
        <span className="flex items-center gap-1.5 max-sm:hidden">
          <Kbd>Enter</Kbd> add · <Kbd>Esc</Kbd> cancel
        </span>
        <Button type="submit" size="sm" disabled={!canSubmit} className="ml-auto">
          Add task
        </Button>
      </footer>
    </form>
  )
}
