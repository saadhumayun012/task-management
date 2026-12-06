import { cn } from '@/shared/lib/cn'

/**
 * The app's mark: a lowercase "t" whose foot sweeps up into a tick. Same
 * drawing as public/icon.svg and the favicon.
 * - `theme`: dark square on light pages, light on dark (follows the theme).
 * - `light`: always a light square, for always-dark surfaces.
 */
export function AppLogo({
  tone = 'theme',
  className,
}: {
  tone?: 'theme' | 'light'
  className?: string
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('size-10 shrink-0', className)}>
      <rect
        width="64"
        height="64"
        rx="18"
        className={tone === 'light' ? 'fill-[#fafaf9]' : 'fill-ink'}
      />
      <g
        transform="translate(1.5 3.5)"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={tone === 'light' ? 'stroke-[#111111]' : 'stroke-ink-inverse'}
      >
        <path d="M25 13v30l19-19" />
        <path d="M17 24h16" />
      </g>
    </svg>
  )
}
