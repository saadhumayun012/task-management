import { redirect } from 'next/navigation'

import { routes } from '@/config/routes'

import { getSession } from '../server/session'

/**
 * On the sign-in and sign-up pages: already signed in, go to the app.
 * Checks the real session, not just that a cookie exists: a stale cookie
 * (session expired or removed) would otherwise bounce between the app and
 * sign-in forever. Renders nothing.
 */
export async function RedirectIfSignedIn() {
  if (await getSession()) redirect(routes.home)
  return null
}
