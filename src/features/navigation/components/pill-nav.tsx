'use client'

import { ListTodo, Plus, Search, Settings, Trash2, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { startTransition, type ReactNode } from 'react'

import { routes } from '@/config/routes'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { ShieldButton } from '@/features/privacy/components/shield-button'
import { useShield } from '@/features/privacy/components/shield-provider'
import { cn } from '@/shared/lib/cn'

import { useDragReorder } from '../hooks/use-drag-reorder'
import type { NavKey } from '../lib/nav-order'
import { dockLayout, type NavPosition } from '../lib/nav-position'
import { setNavOrder } from '../server/actions'

type PillNavProps = {
  position: NavPosition
  order: NavKey[]
  unread: number
  trashCount: number
}

export function PillNav({ position, order, unread, trashCount }: PillNavProps) {
  const pathname = usePathname()
  const { pinReset } = useShield()
  const layout = dockLayout[position]
  const { containerRef, items, dragging, itemProps } = useDragReorder(order, (next) => {
    startTransition(() => setNavOrder(next))
  })

  const buttons: Record<NavKey, ReactNode> = {
    tasks: (
      <NavIconLink
        href={routes.home}
        label="Tasks"
        icon={ListTodo}
        active={pathname === routes.home}
      />
    ),
    search: (
      <NavIconLink
        href={routes.search}
        label="Search"
        tour="search"
        icon={Search}
        active={pathname === routes.search}
      />
    ),
    shield: <ShieldButton />,
    notifications: <NotificationBell unread={unread} />,
    trash: (
      <NavIconLink
        href={routes.trash}
        label={
          trashCount > 0 ? `Trash, ${trashCount} ${trashCount === 1 ? 'item' : 'items'}` : 'Trash'
        }
        title="Trash"
        tour="trash"
        icon={Trash2}
        active={pathname === routes.trash}
        dot={trashCount > 0}
      />
    ),
    settings: (
      <NavIconLink
        href={routes.settings}
        label={pinReset ? 'Settings, set a new PIN' : 'Settings'}
        title="Settings"
        tour="settings"
        icon={Settings}
        active={pathname === routes.settings}
        dot={pinReset}
      />
    ),
    'new-task': (
      <Link
        href={routes.newTask}
        scroll={false}
        aria-label="New task"
        title="New task"
        data-tour="new-task"
        className="flex size-10 items-center justify-center rounded-full bg-ink text-ink-inverse transition-colors hover:bg-ink/85"
      >
        <Plus className="size-[18px]" strokeWidth={2} aria-hidden />
      </Link>
    ),
  }

  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center',
        layout.dock,
      )}
    >
      <nav
        ref={containerRef}
        aria-label="Main"
        data-tour="nav"
        className={cn(
          'pointer-events-auto relative flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1.5 shadow-float backdrop-blur-xl',
          layout.pill,
        )}
      >
        {/* Press and drag any button to move it (see useDragReorder). */}
        {items.map((key) => (
          <div
            key={key}
            {...itemProps(key)}
            className={cn(
              'relative touch-none rounded-full select-none',
              dragging === key &&
                'z-10 cursor-grabbing bg-surface shadow-float [&>*]:pointer-events-none',
            )}
          >
            {buttons[key]}
          </div>
        ))}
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
  /** A small red dot, like the bell's, when there's something inside. */
  dot?: boolean
  /** Its stop in the welcome tour. */
  tour?: string
}

/** A round icon-only entry that opens a modal over the current page. */
function NavIconLink({
  href,
  label,
  title = label,
  icon: Icon,
  active,
  dot,
  tour,
}: NavIconLinkProps) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={label}
      title={title}
      data-tour={tour}
      className={cn(
        'relative flex size-10 items-center justify-center rounded-full transition-colors duration-150',
        active ? 'bg-hover text-ink' : 'text-ink-muted hover:bg-hover hover:text-ink',
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
      {dot ? (
        <span
          aria-hidden
          className="absolute top-[9px] right-[11px] size-1.5 rounded-full bg-danger ring-[1.5px] ring-surface"
        />
      ) : null}
    </Link>
  )
}
