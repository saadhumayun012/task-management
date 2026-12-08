import 'server-only'

import { CODE_MINUTES } from '@/features/auth/lib/code'

import { after } from 'next/server'

import { sendEmail } from './send'

export type CodePurpose = 'verify-email' | 'sign-in' | 'reset-password'

const WHY: Record<CodePurpose, { subject: string; line: string }> = {
  'verify-email': {
    subject: 'Confirm your email',
    line: 'Use this code to confirm your email and finish making your account.',
  },
  'sign-in': {
    subject: 'Your sign-in code',
    line: 'Use this code to finish signing in.',
  },
  'reset-password': {
    subject: 'Reset your password',
    line: 'Use this code to choose a new password.',
  },
}

export { CODE_MINUTES }

/**
 * Emails a one-time code after the response has gone out, so a slow or
 * failing send can't reveal whether an account exists. `after` (not a bare
 * promise) keeps a serverless function alive until the email is sent; on
 * Vercel a promise left running is cut off once the response is sent.
 */
export function sendCodeEmail(to: string, code: string, purpose: CodePurpose) {
  const { subject, line } = WHY[purpose]
  const text = `${line}\n\n${code}\n\nIt works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.`
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:420px;margin:0 auto;padding:32px 24px;color:#111">
  <p style="margin:0 0 24px;font-size:15px;font-weight:600">Task management</p>
  <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#444">${line}</p>
  <p style="margin:0 0 20px;font-size:32px;font-weight:600;letter-spacing:8px">${code}</p>
  <p style="margin:0;font-size:13px;line-height:1.5;color:#888">It works for ${CODE_MINUTES} minutes. If you didn’t ask for it, you can ignore this email.</p>
</div>`
  const send = () => sendEmail({ to, subject: `${subject}: ${code}`, text, html })
  try {
    after(send)
  } catch {
    // Outside a request (a script, a test): just send.
    void send()
  }
}
