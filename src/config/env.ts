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
  /**
   * Gmail sends the email codes, to any address, no domain needed. Without
   * these two, codes are only printed in the dev terminal.
   * The app password comes from Google Account → Security → App passwords
   * (needs 2-Step Verification); Google shows it with spaces, which are dropped.
   */
  GMAIL_USER: z.email().optional(),
  GMAIL_APP_PASSWORD: z
    .string()
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().length(16, 'GMAIL_APP_PASSWORD must be the 16-letter app password'))
    .optional(),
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
