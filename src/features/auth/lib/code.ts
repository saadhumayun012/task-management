/** How long an emailed code works, in minutes. Also how long before a new one can be sent. */
export const CODE_MINUTES = 5

/** Every sign-in ends after this many days, remembered device or not. */
export const SESSION_DAYS = 60

/** 300 → "5:00" */
export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}
