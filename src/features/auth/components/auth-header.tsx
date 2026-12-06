import { siteConfig } from '@/config/site'
import { AppLogo } from '@/shared/ui'

export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="mb-8 flex flex-col gap-10">
      {/* Wide screens show the logo in the dark panel instead. */}
      <div className="flex items-center gap-2.5 lg:hidden">
        <AppLogo className="size-9" />
        <span className="text-[15px] font-semibold tracking-[-0.01em]">{siteConfig.name}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="text-sm text-ink-muted">{subtitle}</p>
      </div>
    </header>
  )
}
