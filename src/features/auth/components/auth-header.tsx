export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="mb-10 flex flex-col items-center gap-4 text-center">
      <span
        aria-hidden
        className="flex size-11 items-center justify-center rounded-[14px] bg-ink text-sm font-semibold text-ink-inverse"
      >
        T
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="text-sm text-ink-muted">{subtitle}</p>
      </div>
    </header>
  )
}
