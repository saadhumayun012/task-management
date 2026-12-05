/**
 * Every server action returns this instead of throwing for expected
 * failures, so the UI can show a calm message rather than an error page.
 */
export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string }

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data })

export const fail = (error: string): ActionResult<never> => ({ ok: false, error })
