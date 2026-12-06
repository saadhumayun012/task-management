'use server'

import { cookies } from 'next/headers'

import { NAV_ORDER_COOKIE, parseNavOrder } from '../lib/nav-order'
import { NAV_POSITION_COOKIE, parseNavPosition } from '../lib/nav-position'

const ONE_YEAR = 60 * 60 * 24 * 365

export async function setNavPosition(value: string) {
  const position = parseNavPosition(value)
  const store = await cookies()
  store.set(NAV_POSITION_COOKIE, position, {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
    httpOnly: true,
  })
}

export async function setNavOrder(keys: string[]) {
  const order = parseNavOrder(keys.join(','))
  const store = await cookies()
  store.set(NAV_ORDER_COOKIE, order.join(','), {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
    httpOnly: true,
  })
}
