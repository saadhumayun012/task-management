import 'server-only'

import { eq, inArray } from 'drizzle-orm'
import { sendNotification, WebPushError } from 'web-push'

import { webPushConfig } from '@/config/env'
import { db } from '@/server/db'
import { pushSubscriptions } from '@/server/db/schema'

import type { PushPayload } from '../types'

/** Deliver one notification to every device the user turned alerts on for. */
export async function sendPushToUser(userId: string, payload: PushPayload) {
  if (!webPushConfig) return

  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))

  const gone: string[] = []
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
          {
            vapidDetails: webPushConfig!,
            // A reminder an hour late is noise; let the push service drop it.
            TTL: 60 * 60,
            urgency: 'high',
            topic: payload.tag.replaceAll('-', '').slice(0, 32),
          },
        )
      } catch (error) {
        // 404/410: the browser unsubscribed or the app was uninstalled.
        if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
          gone.push(sub.id)
        } else {
          console.error('[push] delivery failed', error)
        }
      }
    }),
  )

  if (gone.length > 0) {
    await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone))
  }
}
