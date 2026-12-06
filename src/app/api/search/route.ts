import { NextResponse, type NextRequest } from 'next/server'

import { getSession } from '@/features/auth/server/session'
import { getTimeZone } from '@/features/preferences/server/get-timezone'
import { getShieldLock } from '@/features/privacy/server/lock'
import { searchTasks, searchWords } from '@/features/search/server/search'
import type { SearchResponse } from '@/features/search/types'
import { todayIn } from '@/shared/lib/dates'

const MAX_QUERY_LENGTH = 200

/** GET /api/search?q=… — the search box calls this as you type (debounced). */
export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Signed out' }, { status: 401 })
  if ((await getShieldLock()).sealed) {
    return NextResponse.json({ error: 'The screen is locked' }, { status: 423 })
  }

  const started = performance.now()
  const timeZone = await getTimeZone()
  const words = searchWords(
    (request.nextUrl.searchParams.get('q') ?? '').slice(0, MAX_QUERY_LENGTH),
  )
  const results = await searchTasks(session.user.id, timeZone, words)

  const body: SearchResponse = {
    results,
    today: todayIn(timeZone),
    tookMs: Math.round(performance.now() - started),
  }
  return NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } })
}
