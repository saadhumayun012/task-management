'use client'

import { Plus } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { routes } from '@/config/routes'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { cn } from '@/shared/lib/cn'

import { navItems } from '../config'
import { dockLayout, isVertical, type NavPosition } from '../lib/nav-position'
import { NavPositionMenu } from './nav-position-menu'

type PillNavProps = {
  position: NavPosition
  onPositionChange: (position: NavPosition) => void
  unread: number
}

export function PillNav({ position, onPositionChange, unread }: PillNavProps) {
  const pathname = usePathname()
  const vertical = isVertical(position)
  const layout = dockLayout[position]

  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center',
        layout.dock,
      )}
    >
      <nav
        aria-label="Main"
        className={cn(
          'pointer-events-auto relative flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1.5 shadow-float backdrop-blur-xl',
          layout.pill,
        )}
      >
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-10 min-w-10 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors duration-150',
                active
                  ? 'bg-ink pr-4 pl-3 text-ink-inverse'
                  : 'text-ink-muted hover:bg-hover hover:text-ink',
                active && vertical && 'md:px-0',
              )}
            >
              <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
              {active ? <span className={cn(vertical && 'md:hidden')}>{label}</span> : null}
            </Link>
          )
        })}

        <span
          aria-hidden
          className={cn('mx-1 h-6 w-px bg-line', vertical && 'md:mx-0 md:my-1 md:h-px md:w-6')}
        />

        <NotificationBell unread={unread} />
        <NavPositionMenu position={position} onChange={onPositionChange} />

        <Link
          href={routes.newTask}
          scroll={false}
          aria-label="New task"
          title="New task (N)"
          className="flex size-10 items-center justify-center rounded-full bg-ink text-ink-inverse transition-colors hover:bg-ink/85"
        >
          <Plus className="size-[18px]" strokeWidth={2} aria-hidden />
        </Link>
      </nav>
    </div>
  )
}
