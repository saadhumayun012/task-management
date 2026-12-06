import { requireUser } from '@/features/auth/server/session'

import { TrashPanel } from '../components/trash-panel'
import { TRASH_RETENTION_DAYS, getTrash } from '../server/trash'

export async function TrashScreen() {
  const user = await requireUser()
  const items = await getTrash(user.id)
  return <TrashPanel items={items} retentionDays={TRASH_RETENTION_DAYS} />
}
