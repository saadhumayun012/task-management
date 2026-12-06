import 'server-only'

import { sql } from 'drizzle-orm'
import { cache } from 'react'

import { getSession, requireUser } from '@/features/auth/server/session'
import { db } from '@/server/db'

/**
 * This device's shield, read once per request. "Sealed" = up and protected
 * by a PIN: the server then sends none of the user's tasks, notes or lists,
 * so there's nothing in the browser for anyone to find, Inspect included.
 */
export const getShieldLock = cache(async () => {
  const session = await getSession()
  if (!session) return { locked: false, hasPin: false, pinReset: false, sealed: false }

  const [row] = await db.execute<{ locked: boolean; has_pin: boolean; pin_reset: boolean }>(sql`
    select exists(select 1 from shield_lock where session_id = ${session.session.id}) as locked,
           coalesce(s.shield_pin_hash is not null, false) as has_pin,
           coalesce(s.shield_pin_reset, false) as pin_reset
    from (select 1) one
    left join user_settings s on s.user_id = ${session.user.id}`)
  const locked = Boolean(row?.locked)
  const hasPin = Boolean(row?.has_pin)
  return { locked, hasPin, pinReset: Boolean(row?.pin_reset), sealed: locked && hasPin }
})

/** For screens: the user, or null while the shield is sealed (render nothing). */
export async function requireOpenUser() {
  const [user, lock] = await Promise.all([requireUser(), getShieldLock()])
  return lock.sealed ? null : user
}

/** For server actions: no reads or changes behind a sealed shield. */
export async function requireUnlockedUser() {
  const [user, lock] = await Promise.all([requireUser(), getShieldLock()])
  if (lock.sealed) throw new Error('The screen is locked')
  return user
}
