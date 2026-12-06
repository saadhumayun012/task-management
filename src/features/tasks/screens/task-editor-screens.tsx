import { notFound } from 'next/navigation'

import { requireOpenUser } from '@/features/privacy/server/lock'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { todayIn } from '@/shared/lib/dates'

import { TaskComposer } from '../components/editor/task-composer'
import { TaskEditor } from '../components/editor/task-editor'
import { idSchema } from '../lib/schemas'
import { getLists, getTaskDetail } from '../server/queries'

/**
 * Screens shown both as a modal (intercepted route) and as a full page.
 * The routes only decide the frame; these decide the content.
 */

export async function TaskDetailScreen({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user, timeZone] = await Promise.all([params, requireOpenUser(), getTimeZone()])
  if (!user) return null
  if (!idSchema.safeParse(id).success) notFound()

  const [task, lists] = await Promise.all([getTaskDetail(user.id, id), getLists(user.id)])
  if (!task) notFound()

  return <TaskEditor task={task} lists={lists} today={todayIn(timeZone)} />
}

export async function NewTaskScreen() {
  const [user, timeZone] = await Promise.all([requireOpenUser(), getTimeZone()])
  if (!user) return null
  const lists = await getLists(user.id)
  return <TaskComposer lists={lists} today={todayIn(timeZone)} />
}

export function TaskEditorSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading task"
      className="flex animate-pulse flex-col gap-5 p-7"
    >
      <div className="flex items-center gap-4">
        <div className="size-5 rounded-full bg-sunken" />
        <div className="h-7 w-2/3 rounded-lg bg-sunken" />
      </div>
      <div className="flex gap-2 pl-9">
        <div className="h-8 w-24 rounded-full bg-sunken" />
        <div className="h-8 w-20 rounded-full bg-sunken" />
        <div className="h-8 w-20 rounded-full bg-sunken" />
      </div>
      <div className="ml-9 h-12 rounded-lg bg-sunken" />
    </div>
  )
}
