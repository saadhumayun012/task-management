import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

import { publicRoutes, routes } from '@/config/routes'

/**
 * Optimistic gate: only checks that a session cookie exists, so it stays
 * fast. The authoritative check is `requireUser()` on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(getSessionCookie(request))
  const isPublic = publicRoutes.includes(pathname)

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL(routes.signIn, request.url))
  }
  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL(routes.home, request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sw\\.js|.*\\.(?:svg|png|jpg|ico|webp)$).*)',
  ],
}
