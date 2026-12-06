import 'server-only'

import { cookies } from 'next/headers'

import { NAV_ORDER_COOKIE, parseNavOrder } from '../lib/nav-order'
import { NAV_POSITION_COOKIE, parseNavPosition } from '../lib/nav-position'

export async function getNavPosition() {
  const store = await cookies()
  return parseNavPosition(store.get(NAV_POSITION_COOKIE)?.value)
}

export async function getNavOrder() {
  const store = await cookies()
  return parseNavOrder(store.get(NAV_ORDER_COOKIE)?.value)
}
