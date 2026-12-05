import Link from 'next/link'

import { routes } from '@/config/routes'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-5 text-center">
      <p className="text-[15px] text-ink">This page doesn’t exist — or it was deleted.</p>
      <Link
        href={routes.home}
        className="text-[13px] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Back to your tasks
      </Link>
    </main>
  )
}
