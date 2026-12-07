type AuthError = { code?: string; message?: string } | null | undefined

/** Better Auth's error codes, in plain words. */
const MESSAGES: Record<string, string> = {
  INVALID_OTP: 'That code isn’t right. Check your email and try again.',
  OTP_EXPIRED: 'That code has expired. Send a new one.',
  TOO_MANY_ATTEMPTS: 'Too many wrong codes. Send a new one.',
  INVALID_CODE: 'That code isn’t right. Check your email and try again.',
  INVALID_EMAIL_OR_PASSWORD: 'That email and password don’t match.',
  USER_ALREADY_EXISTS: 'There’s already an account with this email. Sign in instead.',
  PASSWORD_TOO_SHORT: 'Use at least 8 characters for your password.',
}

export function authErrorMessage(error: AuthError) {
  return (
    (error?.code && MESSAGES[error.code]) ||
    error?.message ||
    'Something went wrong. Please try again.'
  )
}

/** s•••@gmail.com: enough to recognise, not enough to read over a shoulder. */
export function maskEmail(email: string) {
  const [name = '', domain = ''] = email.split('@')
  return `${name.slice(0, 1)}•••@${domain}`
}
