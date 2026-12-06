'use client'

import { X } from 'lucide-react'
import { useEffectEvent, useLayoutEffect, useState, useTransition } from 'react'

import { usePreferences } from '@/features/preferences/components/preferences-provider'
import { newId } from '@/shared/lib/id'
import { toast } from '@/shared/lib/toast'
import { Button, IconButton, useCloseRoute } from '@/shared/ui'

import { wallClock } from '../../lib/reminders'
import { createTask } from '../../server/actions'
import type { IsoDate, ListSummary, Reminder, TaskFields } from '../../types'
import { NOTES_INPUT_CLASS } from './notes-field'
import { ColorPicker } from './color-picker'
import { PropertyPills } from './property-pills'
import { TITLE_INPUT_CLASS } from './title-field'

type TaskComposerProps = {
  lists: ListSummary[]
  today: IsoDate
}

/** A new task is stamped with the moment it was added; change it if you like. */
function initialFields(listId: string | null): TaskFields {
  return { title: '', notes: null, listId, priority: 'none', color: null, ...stamp() }
}

function stamp() {
  const now = wallClock()
  return { dueDate: now.date, dueTime: now.time }
}

/** Create a task with everything set up front. Title first; the rest is optional. */
export function TaskComposer({ lists, today }: TaskComposerProps) {
  const close = useCloseRoute()
  const { defaultListId } = usePreferences()
  const [fields, setFields] = useState<TaskFields>(() => initialFields(defaultListId))
  const [reminder, setReminder] = useState<Reminder | null>(null)

  // Closing only *hides* this route (Next keeps it in <Activity> to preserve
  // state), so a reopened composer would show the last draft. Clear it on
  // hide, and stamp the time afresh each time it's shown.
  const reset = useEffectEvent(() => {
    setFields(initialFields(defaultListId))
    setReminder(null)
  })
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to the moment it's shown, before paint
    setFields((current) => ({ ...current, ...stamp() }))
    return () => reset()
  }, [])
  const [pending, startTransition] = useTransition()
  const canSubmit = fields.title.trim().length > 0 && !pending

  function update(patch: Partial<TaskFields>) {
    setFields((current) => ({ ...current, ...patch }))
    // "At due time" means nothing once the time is gone.
    if ((patch.dueDate === null || patch.dueTime === null) && reminder?.kind === 'before') {
      setReminder(null)
    }
  }

  function submit() {
    if (!canSubmit) return
    startTransition(async () => {
      const result = await createTask({
        id: newId(),
        ...fields,
        reminder,
      })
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
      data-card={fields.color ?? undefined}
      className="flex flex-col rounded-[inherit] transition-colors duration-200"
    >
      <div className="flex flex-col gap-5 px-7 pt-7 pb-6 max-sm:px-5">
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className="mt-[7px] size-5 shrink-0 rounded-full border-[1.5px] border-dashed border-line-strong"
          />
          <textarea
            aria-label="Title"
            data-tour="task-title"
            autoFocus
            data-autofocus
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
          <div data-tour="task-details">
            <PropertyPills
              fields={fields}
              lists={lists}
              today={today}
              onChange={update}
              reminder={reminder}
              onReminderChange={setReminder}
            />
          </div>
          <textarea
            aria-label="Notes"
            data-tour="task-notes"
            rows={2}
            value={fields.notes ?? ''}
            placeholder="Notes"
            onChange={(event) => update({ notes: event.target.value || null })}
            className={NOTES_INPUT_CLASS}
          />
        </div>
      </div>

      <footer className="flex items-center gap-3 border-t border-line/70 py-3 pr-4 pl-16 text-xs text-ink-muted max-sm:pl-14">
        <div data-tour="task-color">
          <ColorPicker value={fields.color} onChange={(color) => update({ color })} />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={!canSubmit}
          className="ml-auto shrink-0 whitespace-nowrap"
          data-tour="task-save"
        >
          Add task
        </Button>
      </footer>
    </form>
  )
}
