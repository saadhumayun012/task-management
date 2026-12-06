'use server'

import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { getSession, requireUser } from '@/features/auth/server/session'
import { fail, ok, type ActionResult } from '@/shared/lib/action-result'
import { auth } from '@/server/auth'
import { db } from '@/server/db'
import { shieldLocks, userSettings } from '@/server/db/schema'

import { isPin, PIN_MAX_TRIES, PIN_RETRY_SECONDS } from '../lib/shield'

type ShieldSettings = Partial<{
  shieldPinHash: string | null
  shieldPinReset: boolean
  shieldFailedTries: number
  shieldRetryAt: Date | null
}>

async function saveSettings(userId: string, set: ShieldSettings) {
  await db
    .insert(userSettings)
    .values({ userId, ...set })
    .onConflictDoUpdate({ target: userSettings.userId, set })
}

/**
 * Checks a PIN against the saved one. Wrong tries are counted on the server,
 * so a reload doesn't reset them; too many and the next try has to wait.
 * Fine when no PIN is set.
 */
async function checkPin(userId: string, pin: unknown): Promise<ActionResult> {
  const [row] = await db
    .select({
      hash: userSettings.shieldPinHash,
      tries: userSettings.shieldFailedTries,
      retryAt: userSettings.shieldRetryAt,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1)
  if (!row?.hash) return ok(undefined)

  const wait = row.retryAt ? Math.ceil((row.retryAt.getTime() - Date.now()) / 1000) : 0
  if (wait > 0) return fail(`Too many tries. Wait ${wait} seconds.`)

  if (isPin(pin) && (await verifyPassword({ hash: row.hash, password: pin }))) {
    if (row.tries > 0 || row.retryAt) {
      await saveSettings(userId, { shieldFailedTries: 0, shieldRetryAt: null })
    }
    return ok(undefined)
  }

  const tries = row.tries + 1
  if (tries >= PIN_MAX_TRIES) {
    await saveSettings(userId, {
      shieldFailedTries: 0,
      shieldRetryAt: new Date(Date.now() + PIN_RETRY_SECONDS * 1000),
    })
    return fail(`Too many tries. Wait ${PIN_RETRY_SECONDS} seconds.`)
  }
  await saveSettings(userId, { shieldFailedTries: tries })
  return fail('Wrong PIN')
}

/** The signed-in session: the shield is per device, and a device is a session. */
async function requireSession() {
  await requireUser()
  return (await getSession())!.session
}

/** Raise the shield on this device. */
export async function lockShield(): Promise<ActionResult> {
  const session = await requireSession()
  await db.insert(shieldLocks).values({ sessionId: session.id }).onConflictDoNothing()
  return ok(undefined)
}

/** Lower it: with the PIN, if one is set. */
export async function unlockShield(pin?: string): Promise<ActionResult> {
  const session = await requireSession()
  const checked = await checkPin(session.userId, pin)
  if (!checked.ok) return checked
  await db.delete(shieldLocks).where(eq(shieldLocks.sessionId, session.id))
  return ok(undefined)
}

/** Is this the PIN? For Settings, before changing it. Counts as a try. */
export async function verifyShieldPin(pin: string): Promise<ActionResult> {
  const user = await requireUser()
  return checkPin(user.id, pin)
}

/** Set a PIN, or change it (the current one is needed then). */
export async function setShieldPin(input: { pin: string; currentPin?: string }) {
  const user = await requireUser()
  if (!isPin(input.pin)) return fail('The PIN must be 4 digits')
  const checked = await checkPin(user.id, input.currentPin)
  if (!checked.ok) return checked

  await saveSettings(user.id, {
    shieldPinHash: await hashPassword(input.pin),
    shieldPinReset: false,
    shieldFailedTries: 0,
    shieldRetryAt: null,
  })
  revalidatePath('/', 'layout')
  return ok(undefined)
}

/** Back to opening the shield with a click. Needs the current PIN. */
export async function removeShieldPin(currentPin: string) {
  const user = await requireUser()
  const checked = await checkPin(user.id, currentPin)
  if (!checked.ok) return checked

  await saveSettings(user.id, { shieldPinHash: null, shieldPinReset: false })
  revalidatePath('/', 'layout')
  return ok(undefined)
}

/** "Not now" on the offer to set a new PIN after a reset. */
export async function dismissPinReset() {
  const user = await requireUser()
  await saveSettings(user.id, { shieldPinReset: false })
  revalidatePath('/', 'layout')
  return ok(undefined)
}

/**
 * Forgot the PIN: remove it and sign out. Getting back in takes the account
 * password, which is what keeps this safe.
 */
export async function forgotShieldPin() {
  const user = await requireUser()
  await saveSettings(user.id, {
    shieldPinHash: null,
    shieldPinReset: true,
    shieldFailedTries: 0,
    shieldRetryAt: null,
  })
  // Signing out deletes the session, and with it this device's lock.
  await auth.api.signOut({ headers: await headers() })
  return ok(undefined)
}
