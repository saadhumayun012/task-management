import { timingSafeEqual } from 'node:crypto'

import { NextResponse, type NextRequest } from 'next/server'

import { env } from '@/config/env'
import { runTrashHousekeeping } from '@/features/tasks/server/trash'

/**
 * GET /api/cron/trash: the daily housekeeping on Vercel (vercel.json).
 * Vercel calls it with "Authorization: Bearer <CRON_SECRET>"; anyone else
 * gets a 401.
 */
export async function GET(request: NextRequest) {
  // Read first, before any early return: a handler that never touches the
  // request is prerendered at build time and would never run again.
  const authorization = request.headers.get('authorization')
  if (!env.CRON_SECRET) {
    return NextResponse.json({ error: 'Cron is not set up' }, { status: 404 })
  }
  if (!isAuthorized(authorization, env.CRON_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const started = performance.now()
  await runTrashHousekeeping()
  return NextResponse.json(
    { ok: true, tookMs: Math.round(performance.now() - started) },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

/** Compares in constant time, so the secret can't be guessed byte by byte. */
function isAuthorized(header: string | null, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(header ?? '')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
