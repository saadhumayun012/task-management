/**
 * The privacy shield: one click hides everything on screen. Reminders still
 * ring on top of it.
 *
 * Whether it's up is kept on the server per signed-in device (session), so a
 * reload, a new tab or clearing cookies doesn't open it. An optional PIN
 * (account-wide) is then needed; with one, the server also stops sending
 * the user's data until it's entered (see server/lock.ts).
 */
export const PIN_LENGTH = 4
/** Wrong PINs in a row before the next try has to wait. */
export const PIN_MAX_TRIES = 5
export const PIN_RETRY_SECONDS = 30

export const isPin = (value: unknown): value is string =>
  typeof value === 'string' && new RegExp(`^\\d{${PIN_LENGTH}}$`).test(value)

export type ShieldState = {
  /** The shield is up on this device. */
  locked: boolean
  /** Opening it needs the PIN. */
  hasPin: boolean
  /** "Forgot PIN" removed the PIN; Settings offers to set a new one. */
  pinReset: boolean
}
