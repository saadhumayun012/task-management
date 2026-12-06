'use client'

import { Bell } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { routes } from '@/config/routes'
import { cn } from '@/shared/lib/cn'

/** Nav entry to the inbox. A single dot says "something's waiting" — no counters shouting. */
export function NotificationBell({ unread }: { unread: number }) {
  const active = usePathname() === routes.notifications

  return (
    <Link
      href={routes.notifications}
      scroll={false}
      aria-label={unread > 0 ? `Notifications, ${unread} new` : 'Notifications'}
      title="Notifications"
      data-tour="notifications"
      className={cn(
        'relative flex size-10 items-center justify-center rounded-full transition-colors duration-150',
        active ? 'bg-hover text-ink' : 'text-ink-muted hover:bg-hover hover:text-ink',
      )}
    >
      <Bell className="size-[18px]" strokeWidth={1.8} aria-hidden />
      {unread > 0 ? (
        <span
          aria-hidden
          className="absolute top-[9px] right-[11px] size-1.5 rounded-full bg-danger ring-[1.5px] ring-surface"
        />
      ) : null}
    </Link>
  )
}
