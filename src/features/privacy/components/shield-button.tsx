'use client'

import { Shield } from 'lucide-react'

import { useShield } from './shield-provider'

/** In the navigation: hide the screen in one click. */
export function ShieldButton() {
  const { lock } = useShield()

  return (
    <button
      type="button"
      aria-label="Hide screen"
      title="Hide screen"
      data-tour="shield"
      onClick={lock}
      className="flex size-10 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors duration-150 hover:bg-hover hover:text-ink"
    >
      <Shield className="size-[18px]" strokeWidth={1.8} aria-hidden />
    </button>
  )
}
