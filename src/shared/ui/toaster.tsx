'use client'

import { useSyncExternalStore } from 'react'

import { cn } from '@/shared/lib/cn'
import { dismissToast, toastStore } from '@/shared/lib/toast'

import { TopLayer } from './top-layer'

export function Toaster({ className }: { className?: string }) {
  const toasts = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    toastStore.getServerSnapshot,
  )

  return (
    <TopLayer>
      <div
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4',
          className,
        )}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              'pointer-events-auto flex animate-pop-in items-center gap-4 rounded-full bg-ink py-2.5 pr-2.5 pl-5 text-sm text-ink-inverse shadow-pop',
              !t.action && 'pr-5',
            )}
          >
            <span className={cn(t.tone === 'danger' && 'text-danger-soft')}>{t.message}</span>
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  t.action!.onClick()
                  dismissToast(t.id)
                }}
                className="cursor-pointer rounded-full bg-ink-inverse/15 px-3 py-1 text-[13px] font-medium transition-colors hover:bg-ink-inverse/25"
              >
                {t.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </TopLayer>
  )
}
