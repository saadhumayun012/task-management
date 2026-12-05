import 'server-only'

import { cookies } from 'next/headers'

import { NAV_POSITION_COOKIE, parseNavPosition } from '../lib/nav-position'

export async function getNavPosition() {
  const store = await cookies()
  return parseNavPosition(store.get(NAV_POSITION_COOKIE)?.value)
}
