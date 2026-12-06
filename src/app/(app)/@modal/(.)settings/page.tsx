import { Suspense } from 'react'

import { SettingsScreen, SettingsSkeleton } from '@/features/settings/screens/settings-screen'
import { RouteModal } from '@/shared/ui'

export default function SettingsModal() {
  return (
    <RouteModal label="Settings" className="sm:max-w-[720px]">
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsScreen />
      </Suspense>
    </RouteModal>
  )
}
