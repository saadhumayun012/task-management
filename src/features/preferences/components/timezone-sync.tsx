'use client'

import { useEffect } from 'react'

import { syncTimeZone } from '../server/actions'

/**
 * Renders nothing. If the server rendered with a different timezone than
 * this device uses (first visit, travel), it saves the right one — the
 * action's cookie write re-renders the page with correct dates.
 */
export function TimeZoneSync({ serverTimeZone }: { serverTimeZone: string }) {
  useEffect(() => {
    const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (deviceTimeZone && deviceTimeZone !== serverTimeZone) void syncTimeZone(deviceTimeZone)
  }, [serverTimeZone])

  return null
}
