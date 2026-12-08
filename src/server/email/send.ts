import 'server-only'

import { createTransport } from 'nodemailer'

import { env } from '@/config/env'
import { siteConfig } from '@/config/site'

type Email = { to: string; subject: string; text: string; html: string }

/**
 * Sends one email through Gmail (GMAIL_USER + GMAIL_APP_PASSWORD). In
 * development the email is also printed in the terminal, so codes still
 * work without them.
 *
 * Never throws: a failed send must look the same to the person signing in,
 * so the reason only goes to the server log ("[email] … refused").
 */
export async function sendEmail(email: Email) {
  if (env.NODE_ENV !== 'production') {
    console.info(`\n[email] to ${email.to}: ${email.subject}\n${email.text}\n`)
  }
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return
  try {
    await sendWithGmail(email)
  } catch (error) {
    console.error('[email] send failed:', error instanceof Error ? error.message : error)
  }
}

/** One SMTP setup per server process, reused for every email. */
let gmail: ReturnType<typeof createTransport> | undefined

async function sendWithGmail(email: Email) {
  gmail ??= createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  })
  try {
    // Gmail always sends from the signed-in account; the name is ours.
    await gmail.sendMail({ from: { name: siteConfig.name, address: env.GMAIL_USER! }, ...email })
  } catch (error) {
    console.error(`[email] Gmail refused: ${error instanceof Error ? error.message : error}`)
  }
}
