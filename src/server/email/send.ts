import 'server-only'

import { env } from '@/config/env'

type Email = { to: string; subject: string; text: string; html: string }

/**
 * Sends one email through Resend. In development the email is also printed
 * in the terminal, so codes still work without a key (or when Resend
 * refuses an address it may not send to yet).
 */
export async function sendEmail(email: Email) {
  if (env.NODE_ENV !== 'production') {
    console.info(`\n[email] to ${email.to}: ${email.subject}\n${email.text}\n`)
  }
  if (!env.RESEND_API_KEY) return

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, ...email }),
  })
  if (!response.ok) {
    // Never throw into the auth flow: the answer must look the same either way.
    console.error(`[email] Resend refused (${response.status}):`, await response.text())
  } else if (env.NODE_ENV !== 'production') {
    // Look this id up in Resend → Emails to see whether it was delivered.
    const { id } = (await response.json()) as { id?: string }
    console.info(`[email] accepted by Resend, id ${id}`)
  }
}
