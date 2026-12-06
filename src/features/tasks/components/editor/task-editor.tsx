'use client'

import { format, parseISO } from 'date-fns'
import { Trash2, X } from 'lucide-react'
import { startTransition, useState } from 'react'

import { toast } from '@/shared/lib/toast'
import { IconButton, useCloseRoute } from '@/shared/ui'

import {
  deleteTask,
  restoreTask,
  setReminder,
  setTaskCompleted,
  updateTask,
} from '../../server/actions'
import type { IsoDate, ListSummary, Reminder, TaskDetail, TaskFields } from '../../types'
import { CheckCircle } from '../check-circle'
import { NotesField } from './notes-field'
import { ColorPicker } from './color-picker'
import { PropertyPills } from './property-pills'
import { StepsField } from './steps-field'
import { TitleField } from './title-field'

type TaskEditorProps = {
  task: TaskDetail
  lists: ListSummary[]
  today: IsoDate
}

const failed = (result: { ok: boolean; error?: string }) => {
  if (!result.ok) toast({ message: result.error ?? 'Couldn’t save', tone: 'danger' })
}

/**
 * View and edit one task. Every change saves on its own — there is no
 * Save button. Local state leads; the server catches up in the background.
 */
export function TaskEditor({ task, lists, today }: TaskEditorProps) {
  const close = useCloseRoute()
  const [fields, setFields] = useState<TaskFields>({
    title: task.title,
    notes: task.notes,
    listId: task.list?.id ?? null,
    priority: task.priority,
    color: task.color,
    dueDate: task.dueDate,
    dueTime: task.dueTime,
  })
  const [completed, setCompleted] = useState(Boolean(task.completedAt))
  const [reminder, setLocalReminder] = useState(task.reminder)

  function save(patch: Partial<TaskFields>) {
    setFields((current) => ({ ...current, ...patch }))
    // The server drops "before due" reminders when the date goes; mirror that here.
    if (patch.dueDate === null && reminder?.kind === 'before') setLocalReminder(null)
    startTransition(async () => failed(await updateTask({ id: task.id, patch })))
  }

  function changeReminder(next: Reminder | null) {
    setLocalReminder(next)
    startTransition(async () => failed(await setReminder({ taskId: task.id, reminder: next })))
  }

  function toggleCompleted() {
    const next = !completed
    setCompleted(next)
    startTransition(async () => failed(await setTaskCompleted({ id: task.id, completed: next })))
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteTask(task.id)
      if (!result.ok) return failed(result)
      close()
      toast({
        message: 'Moved to Trash',
        action: { label: 'Undo', onClick: () => void restoreTask(task.id) },
      })
    })
  }

  return (
    <article
      data-card={fields.color ?? undefined}
      className="flex flex-col rounded-[inherit] transition-colors duration-200"
    >
      <div className="flex flex-col gap-5 px-7 pt-7 pb-6 max-sm:px-5">
        <div className="flex items-start gap-4">
          <span className="pt-[7px]">
            <CheckCircle
              checked={completed}
              overdue={!completed && fields.dueDate !== null && fields.dueDate < today}
              label={completed ? 'Mark as not done' : 'Complete task'}
              onToggle={toggleCompleted}
            />
          </span>
          <TitleField
            value={fields.title}
            onCommit={(title) => save({ title })}
            className={completed ? 'text-ink-subtle line-through' : undefined}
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
            onChange={save}
            reminder={reminder}
            onReminderChange={changeReminder}
          />
          <NotesField value={fields.notes} onCommit={(notes) => save({ notes })} />
          <StepsField taskId={task.id} initialSteps={task.steps} />
        </div>
      </div>

      <footer className="flex items-center gap-3 border-t border-line/70 py-3 pr-4 pl-16 text-xs text-ink-muted max-sm:pl-14">
        <ColorPicker value={fields.color} onChange={(color) => save({ color })} />
        <span className="ml-auto max-sm:hidden">
          Created {format(parseISO(task.createdAt), 'd MMM')}
          {task.postponedCount > 0
            ? ` · Postponed ${task.postponedCount === 1 ? 'once' : `${task.postponedCount}×`}`
            : null}
        </span>
        <button
          type="button"
          onClick={remove}
          className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger max-sm:ml-auto [&_svg]:size-4"
        >
          <Trash2 aria-hidden />
          Delete
        </button>
      </footer>
    </article>
  )
}
