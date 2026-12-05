import 'server-only'

import { z } from 'zod'

/**
 * Server-side environment, validated once at boot.
 * A missing or malformed variable fails fast with a readable message
 * instead of surfacing later as an obscure runtime error.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.url(),
  ALLOW_SIGN_UP: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  /** Web Push. All three or none: without them, reminders stay in-app. */
  VAPID_PUBLIC_KEY: z.string().min(1).optional(),
  VAPID_PRIVATE_KEY: z.string().min(1).optional(),
  VAPID_SUBJECT: z.string().startsWith('mailto:').or(z.url()).optional(),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`).join('\n')
  throw new Error(`Invalid environment variables:\n${issues}`)
}

export const env = parsed.data

/** Web Push settings, or `null` when push isn't configured. */
export const webPushConfig =
  env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
    ? {
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY,
        subject: env.VAPID_SUBJECT ?? 'mailto:admin@localhost',
      }
    : null
