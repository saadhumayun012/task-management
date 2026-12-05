'use client'

import { Check, Plus, X } from 'lucide-react'
import { startTransition, useState, type KeyboardEvent } from 'react'

import { cn } from '@/shared/lib/cn'
import { toast } from '@/shared/lib/toast'

import { addStep, deleteStep, updateStep } from '../../server/step-actions'
import type { TaskStep } from '../../types'

type StepsFieldProps = {
  taskId: string
  initialSteps: TaskStep[]
}

const reportFailure = (result: { ok: boolean; error?: string }) => {
  if (!result.ok) toast({ message: result.error ?? 'Couldn’t save that step', tone: 'danger' })
}

/** A small checklist inside a task. Local state first; the server follows. */
export function StepsField({ taskId, initialSteps }: StepsFieldProps) {
  const [steps, setSteps] = useState(initialSteps)
  const [draft, setDraft] = useState('')

  const done = steps.filter((s) => s.done).length

  function add() {
    const title = draft.trim()
    if (!title) return
    const step = { id: crypto.randomUUID(), title, done: false }
    setSteps((current) => [...current, step])
    setDraft('')
    startTransition(async () => reportFailure(await addStep({ ...step, taskId })))
  }

  function patch(id: string, change: Partial<Pick<TaskStep, 'title' | 'done'>>) {
    setSteps((current) => current.map((s) => (s.id === id ? { ...s, ...change } : s)))
    startTransition(async () => reportFailure(await updateStep({ id, patch: change })))
  }

  function remove(id: string) {
    setSteps((current) => current.filter((s) => s.id !== id))
    startTransition(async () => reportFailure(await deleteStep(id)))
  }

  function onDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      add()
    }
  }

  return (
    <section aria-label="Steps" className="flex flex-col">
      {steps.length > 0 ? (
        <div className="flex items-center gap-3 pb-2">
          <span className="text-xs font-medium text-ink-muted">Steps</span>
          <span className="text-xs text-ink-subtle">
            {done}/{steps.length}
          </span>
          <span className="h-1 max-w-28 flex-1 overflow-hidden rounded-full bg-sunken">
            <span
              className="block h-full rounded-full bg-ink transition-[width] duration-300 ease-out-soft"
              style={{ width: `${(done / steps.length) * 100}%` }}
            />
          </span>
        </div>
      ) : null}

      <ul className="flex flex-col">
        {steps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            onToggle={() => patch(step.id, { done: !step.done })}
            onRename={(title) => patch(step.id, { title })}
            onRemove={() => remove(step.id)}
          />
        ))}
      </ul>

      <div className="flex items-center gap-3 py-1.5">
        <Plus className="size-4 text-ink-subtle" aria-hidden />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onDraftKeyDown}
          onBlur={add}
          placeholder="Add step"
          aria-label="Add step"
          className="h-7 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle"
        />
      </div>
    </section>
  )
}

type StepRowProps = {
  step: TaskStep
  onToggle: () => void
  onRename: (title: string) => void
  onRemove: () => void
}

function StepRow({ step, onToggle, onRename, onRemove }: StepRowProps) {
  const [title, setTitle] = useState(step.title)

  function commit() {
    const next = title.trim()
    if (!next) return onRemove() // clearing a step's text removes it
    if (next !== step.title) onRename(next)
  }

  return (
    <li className="group/step -mx-1.5 flex items-center gap-3 rounded-lg px-1.5 py-1 hover:bg-hover/70">
      <button
        type="button"
        role="checkbox"
        aria-checked={step.done}
        aria-label={step.done ? `Mark “${step.title}” not done` : `Complete “${step.title}”`}
        onClick={onToggle}
        className={cn(
          'flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border-[1.5px] transition-colors',
          step.done
            ? 'border-ink bg-ink text-ink-inverse'
            : 'border-line-strong hover:border-ink-muted',
        )}
      >
        {step.done ? <Check strokeWidth={3} className="size-3" aria-hidden /> : null}
      </button>
      <input
        value={title}
        aria-label="Step"
        onChange={(event) => setTitle(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        className={cn(
          'h-7 min-w-0 flex-1 bg-transparent text-sm outline-none',
          step.done ? 'text-ink-subtle line-through' : 'text-ink',
        )}
      />
      <button
        type="button"
        aria-label={`Remove “${step.title}”`}
        onClick={onRemove}
        className="flex size-6 cursor-pointer items-center justify-center rounded-md text-ink-subtle opacity-0 transition-opacity group-hover/step:opacity-100 hover:text-ink focus-visible:opacity-100"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </li>
  )
}
