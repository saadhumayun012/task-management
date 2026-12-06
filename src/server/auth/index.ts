import 'server-only'

import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'

import { env } from '@/config/env'
import { db } from '@/server/db'
import { accounts, sessions, users, verifications } from '@/server/db/schema'

import { provisionNewUser } from './provision'

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  /**
   * Dev only: also accept sign-in from the dev server's address on the home
   * network (a phone on the same Wi-Fi). Production trusts baseURL alone.
   */
  trustedOrigins: (request) => {
    if (process.env.NODE_ENV === 'production') return []
    const origin = request?.headers.get('origin')
    return origin && isHomeNetwork(origin) ? [origin] : []
  },
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    /** A personal app: once the owner's account exists, sign-up is switched off. */
    disableSignUp: !env.ALLOW_SIGN_UP,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days — this is "your" device
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => provisionNewUser(user.id),
      },
    },
  },
  /** Must stay last: lets server actions set auth cookies. */
  plugins: [nextCookies()],
})

export type Session = typeof auth.$Infer.Session

/** http://192.168.x.x:port: a private home-network address. */
function isHomeNetwork(origin: string) {
  try {
    return /^192\.168\.\d{1,3}\.\d{1,3}$/.test(new URL(origin).hostname)
  } catch {
    return false
  }
}
