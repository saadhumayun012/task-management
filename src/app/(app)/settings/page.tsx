import type { Metadata } from 'next'
import { Suspense } from 'react'

import { SettingsScreen, SettingsSkeleton } from '@/features/settings/screens/settings-screen'
import { PageCard } from '@/shared/ui'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
  return (
    <PageCard className="max-w-[720px]">
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsScreen />
      </Suspense>
    </PageCard>
  )
}
