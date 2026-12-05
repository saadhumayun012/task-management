import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { routes } from '@/config/routes'
import { auth } from '@/server/auth'

/** One session lookup per request, however many components ask. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }))

/**
 * The single gate for every protected read and every server action.
 * Proxy only does an optimistic cookie check; this is the real one.
 */
export async function requireUser() {
  const session = await getSession()
  if (!session) redirect(routes.signIn)
  return session.user
}
