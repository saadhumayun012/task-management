import { siteConfig } from '@/config/site'
import { AppLogo } from '@/shared/ui'

/**
 * The left half of the sign-in screens on wide screens: what the app is,
 * at a glance. Always dark; a step lighter than the page in dark mode.
 */
export function AuthShowcase() {
  return (
    <aside className="flex w-1/2 shrink-0 flex-col justify-between bg-[#111111] px-14 py-11 text-[#fafaf9] max-lg:hidden dark:bg-surface">
      <div className="flex items-center gap-3">
        <AppLogo tone="light" className="size-9" />
        <span className="text-base font-semibold tracking-[-0.01em]">{siteConfig.name}</span>
      </div>

      <p className="max-w-[540px] text-[clamp(32px,3.4vw,44px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance">
        Everything on your mind,
        <br />
        in one calm place.
      </p>

      <p className="text-xs text-white/40">Just you and your list.</p>
    </aside>
  )
}
