export const NAV_POSITIONS = ['top', 'bottom', 'left', 'right'] as const

export type NavPosition = (typeof NAV_POSITIONS)[number]

export const DEFAULT_NAV_POSITION: NavPosition = 'top'

/** Stored per device in a cookie — a phone and a desktop may want different spots. */
export const NAV_POSITION_COOKIE = 'nav-position'

export function parseNavPosition(value: string | undefined): NavPosition {
  return NAV_POSITIONS.includes(value as NavPosition)
    ? (value as NavPosition)
    : DEFAULT_NAV_POSITION
}

export function isVertical(position: NavPosition) {
  return position === 'left' || position === 'right'
}

/**
 * Layout per position. Phones always get the dock at the bottom (thumb
 * reach, no lost width); the chosen position applies from `md` up.
 */
export const dockLayout: Record<
  NavPosition,
  { dock: string; pill: string; main: string; toast: string }
> = {
  top: {
    dock: 'md:top-4 md:bottom-auto',
    pill: '',
    main: 'md:pt-24 md:pb-16',
    toast: 'md:bottom-8',
  },
  bottom: {
    dock: '',
    pill: '',
    main: 'md:pt-12',
    toast: '',
  },
  left: {
    dock: 'md:inset-x-auto md:inset-y-0 md:left-4 md:items-center',
    pill: 'md:flex-col',
    main: 'md:pt-12 md:pb-16 md:pl-24',
    toast: 'md:bottom-8',
  },
  right: {
    dock: 'md:inset-x-auto md:inset-y-0 md:right-4 md:left-auto md:items-center',
    pill: 'md:flex-col',
    main: 'md:pt-12 md:pb-16 md:pr-24',
    toast: 'md:bottom-8',
  },
}
