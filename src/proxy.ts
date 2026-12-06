import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

import { publicRoutes, routes } from '@/config/routes'

/**
 * Optimistic gate: only checks that a session cookie exists, so it stays
 * fast. The authoritative check is `requireUser()` on the server.
 *
 * It never sends a cookie-holder away from sign-in: the cookie may be stale
 * (session expired or removed), and the app would send them right back.
 * The sign-in pages check the real session instead (RedirectIfSignedIn).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(getSessionCookie(request))
  const isPublic = publicRoutes.includes(pathname)

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL(routes.signIn, request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico|webp)$).*)'],
}
