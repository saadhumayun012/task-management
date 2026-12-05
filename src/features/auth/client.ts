import { createAuthClient } from 'better-auth/react'

/** Browser-side auth client; same origin, so no base URL is needed. */
export const authClient = createAuthClient()
