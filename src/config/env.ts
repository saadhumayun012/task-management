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
  /** Resend (resend.com). Without it, emails are only printed in the dev terminal. */
  RESEND_API_KEY: z.string().startsWith('re_').optional(),
  /**
   * Sender. Without your own domain, Resend only sends from its test address,
   * and only to the email your Resend account uses.
   */
  EMAIL_FROM: z.string().default('Task management <onboarding@resend.dev>'),
  /**
   * Vercel sends it with every Cron call (Authorization: Bearer …), so only
   * Vercel can start the daily housekeeping. Not needed locally.
   */
  CRON_SECRET: z.string().min(32, 'CRON_SECRET must be at least 32 characters').optional(),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`).join('\n')
  throw new Error(`Invalid environment variables:\n${issues}`)
}

export const env = parsed.data
