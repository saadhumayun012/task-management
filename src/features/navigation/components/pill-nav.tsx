'use client'

import { Plus, Settings, Trash2, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { routes } from '@/config/routes'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { cn } from '@/shared/lib/cn'

import { navItems } from '../config'
import { dockLayout, isVertical, type NavPosition } from '../lib/nav-position'

type PillNavProps = {
  position: NavPosition
  unread: number
  trashCount: number
}

export function PillNav({ position, unread, trashCount }: PillNavProps) {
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
        <NavIconLink
          href={routes.trash}
          label={
            trashCount > 0 ? `Trash, ${trashCount} ${trashCount === 1 ? 'item' : 'items'}` : 'Trash'
          }
          title="Trash"
          icon={Trash2}
          active={pathname === routes.trash}
        />
        <NavIconLink
          href={routes.settings}
          label="Settings"
          icon={Settings}
          active={pathname === routes.settings}
        />

        <Link
          href={routes.newTask}
          scroll={false}
          aria-label="New task"
          title="New task"
          className="flex size-10 items-center justify-center rounded-full bg-ink text-ink-inverse transition-colors hover:bg-ink/85"
        >
          <Plus className="size-[18px]" strokeWidth={2} aria-hidden />
        </Link>
      </nav>
    </div>
  )
}

type NavIconLinkProps = {
  href: string
  label: string
  title?: string
  icon: LucideIcon
  active: boolean
}

/** A round icon-only entry that opens a modal over the current page. */
function NavIconLink({ href, label, title = label, icon: Icon, active }: NavIconLinkProps) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={label}
      title={title}
      className={cn(
        'flex size-10 items-center justify-center rounded-full transition-colors duration-150',
        active ? 'bg-hover text-ink' : 'text-ink-muted hover:bg-hover hover:text-ink',
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
    </Link>
  )
}
