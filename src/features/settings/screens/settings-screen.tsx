import { requireOpenUser } from '@/features/privacy/server/lock'
import { getListsWithCounts } from '@/features/lists/server/queries'

import { SettingsPanel } from '../components/settings-panel'

export async function SettingsScreen() {
  const user = await requireOpenUser()
  if (!user) return null
  const lists = await getListsWithCounts(user.id)

  return <SettingsPanel lists={lists} account={{ name: user.name, email: user.email }} />
}

export function SettingsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading settings"
      className="flex animate-pulse flex-col gap-5 p-7"
    >
      <div className="h-6 w-24 rounded-lg bg-sunken" />
      <div className="flex gap-6">
        <div className="flex w-40 flex-col gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 rounded-lg bg-sunken" />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-sunken" />
          ))}
        </div>
      </div>
    </div>
  )
}
