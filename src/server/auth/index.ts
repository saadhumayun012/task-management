import 'server-only'

import { betterAuth } from 'better-auth'
import { and, eq, like } from 'drizzle-orm'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { nextCookies } from 'better-auth/next-js'
import { emailOTP, twoFactor } from 'better-auth/plugins'

import { env } from '@/config/env'
import { SESSION_DAYS } from '@/features/auth/lib/code'
import { isStrongPassword, PASSWORD_HINT } from '@/features/auth/lib/password'
import { db } from '@/server/db'
import { CODE_MINUTES, sendCodeEmail } from '@/server/email/codes'
import { accounts, sessions, twoFactors, users, verifications } from '@/server/db/schema'

import { provisionNewUser } from './provision'
import { trustDeviceAfterSignUp } from './trust-device'

/** Auth endpoints that set a new password. */
const NEW_PASSWORD_PATHS = new Set([
  '/sign-up/email',
  '/email-otp/reset-password',
  '/reset-password',
  '/change-password',
])

const DAY = 60 * 60 * 24
/** Every sign-in ends after this many days, without asking. */
/** A remembered device: 400 days is the longest a browser keeps a cookie. */
const TRUST_DEVICE_SECONDS = 400 * DAY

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
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
      twoFactor: twoFactors,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    /** A personal app: once the owner's account exists, sign-up is switched off. */
    disableSignUp: !env.ALLOW_SIGN_UP,
    /** No session until the email is confirmed with a code. */
    requireEmailVerification: true,
    /** A new password signs every device out. */
    revokeSessionsOnPasswordReset: true,
    /** …and forgets every remembered device, so each one asks for a code again. */
    onPasswordReset: async ({ user }) => {
      await db
        .delete(verifications)
        .where(
          and(like(verifications.identifier, 'trust-device-%'), eq(verifications.value, user.id)),
        )
    },
  },
  emailVerification: {
    /** Confirming the email (which needs the code) signs you in. */
    autoSignInAfterVerification: true,
  },
  session: {
    /**
     * A sign-in lasts 60 days, then ends on its own: using the app doesn't
     * stretch it. Signing in again on a remembered device needs no code.
     */
    expiresIn: SESSION_DAYS * DAY,
    disableSessionRefresh: true,
  },
  hooks: {
    /** The password rules again on the server: the form can be skipped. */
    before: createAuthMiddleware(async (ctx) => {
      if (!NEW_PASSWORD_PATHS.has(ctx.path)) return
      const body = ctx.body as { password?: unknown; newPassword?: unknown } | undefined
      const password = body?.newPassword ?? body?.password
      if (typeof password !== 'string' || !isStrongPassword(password)) {
        throw new APIError('BAD_REQUEST', { message: PASSWORD_HINT, code: 'WEAK_PASSWORD' })
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => provisionNewUser(user.id),
      },
    },
  },
  plugins: [
    /** Codes by email: confirm the email at sign-up, and reset a forgotten password. */
    emailOTP({
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      expiresIn: CODE_MINUTES * 60,
      storeOTP: 'hashed',
      // Not awaited: a slow send must not reveal whether the account exists.
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type === 'email-verification') sendCodeEmail(email, otp, 'verify-email')
        else if (type === 'forget-password') sendCodeEmail(email, otp, 'reset-password')
      },
    }),
    /** After the password, a second code by email. */
    twoFactor({
      issuer: 'Task management',
      /**
       * "Remember me": the device skips the code for good. 400 days is the
       * longest a browser keeps a cookie, and every sign-in (at least once
       * per 60-day session) renews it, so in practice it never runs out.
       */
      trustDeviceMaxAge: TRUST_DEVICE_SECONDS,
      otpOptions: {
        period: CODE_MINUTES,
        storeOTP: 'hashed',
        sendOTP: async ({ user, otp }) => sendCodeEmail(user.email, otp, 'sign-in'),
      },
    }),
    /** "Remember me" on the confirm-email step, after sign-up. */
    trustDeviceAfterSignUp(TRUST_DEVICE_SECONDS),
    /** Must stay last: lets server actions set auth cookies. */
    nextCookies(),
  ],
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
