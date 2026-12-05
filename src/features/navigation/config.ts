import { LayoutGrid, ListTodo, type LucideIcon } from 'lucide-react'

import { routes } from '@/config/routes'

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
}

export const navItems: readonly NavItem[] = [
  { label: 'Tasks', href: routes.home, icon: ListTodo },
  { label: 'Tiles', href: routes.tiles, icon: LayoutGrid },
]
