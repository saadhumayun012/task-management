import 'server-only'

import type { BetterAuthPlugin } from 'better-auth'
import { APIError, createAuthEndpoint, sessionMiddleware } from 'better-auth/api'
import { generateRandomString } from 'better-auth/crypto'

/** Only a session this new may mark its device as remembered. */
const FRESH_SESSION_MS = 2 * 60 * 1000

/**
 * "Remember me" on the confirm-email step after sign-up. That step signs
 * you in without the two-factor code screen, so the two-factor plugin
 * never sets its "trusted device" cookie. This endpoint sets the very same
 * cookie and record (same name, same signature), so the next sign-in on
 * this device skips the code like any other remembered device.
 */
export function trustDeviceAfterSignUp(maxAgeSeconds: number) {
  return {
    id: 'trust-device-after-sign-up',
    endpoints: {
      trustThisDevice: createAuthEndpoint(
        '/trust-this-device',
        { method: 'POST', use: [sessionMiddleware] },
        async (ctx) => {
          const { session, user } = ctx.context.session
          // Right after signing in only: an old (maybe stolen) session can't use it.
          if (Date.now() - new Date(session.createdAt).getTime() > FRESH_SESSION_MS) {
            throw new APIError('FORBIDDEN', { message: 'Only right after signing in.' })
          }
          const cookie = ctx.context.createAuthCookie('trust_device', { maxAge: maxAgeSeconds })
          const identifier = `trust-device-${generateRandomString(32)}`
          const token = await sign(ctx.context.secret, `${user.id}!${identifier}`)
          await ctx.context.internalAdapter.createVerificationValue({
            value: user.id,
            identifier,
            expiresAt: new Date(Date.now() + maxAgeSeconds * 1000),
          })
          await ctx.setSignedCookie(
            cookie.name,
            `${token}!${identifier}`,
            ctx.context.secret,
            cookie.attributes,
          )
          return ctx.json({ trusted: true })
        },
      ),
    },
  } satisfies BetterAuthPlugin
}

/** HMAC-SHA256, base64url without padding: what the two-factor plugin checks. */
async function sign(secret: string, data: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  return Buffer.from(signature).toString('base64url')
}
