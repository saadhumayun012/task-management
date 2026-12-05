import 'server-only'

import { cookies } from 'next/headers'

import { isValidTimeZone } from '@/shared/lib/dates'

import { FALLBACK_TIMEZONE, TIMEZONE_COOKIE } from '../lib/timezone'

export async function getTimeZone() {
  const value = (await cookies()).get(TIMEZONE_COOKIE)?.value
  return isValidTimeZone(value) ? value : FALLBACK_TIMEZONE
}
