'use client'

import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { useDismiss } from '@/shared/hooks/use-dismiss'
import { cn } from '@/shared/lib/cn'

type TriggerProps = {
  'aria-expanded': boolean
  'aria-controls': string
  'aria-haspopup': 'dialog'
  onClick: () => void
}

type PopoverProps = {
  /** Render the trigger; spread `props` onto the button. */
  trigger: (props: TriggerProps, open: boolean) => ReactNode
  /** Render the panel; call `close` after a final choice. */
  children: (close: () => void) => ReactNode
  label: string
  align?: 'start' | 'end'
  className?: string
}

/** A small anchored panel that closes on outside click or Escape. */
export function Popover({ trigger, children, label, align = 'start', className }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const close = useCallback(() => setOpen(false), [])

  useDismiss(rootRef, open, close)

  // On a phone a menu can be wider than the room beside its button: slide it
  // sideways so it stays on screen (and inside the open modal).
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const place = () => {
      panel.style.translate = ''
      const rect = panel.getBoundingClientRect()
      const frame = panel.closest('dialog')?.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const min = Math.max(0, frame?.left ?? 0) + EDGE
      const max = Math.min(width, frame?.right ?? width) - EDGE
      let shift = 0
      if (rect.right > max) shift = max - rect.right
      if (rect.left + shift < min) shift = min - rect.left
      if (shift) panel.style.translate = `${Math.round(shift)}px 0`
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      {trigger(
        {
          'aria-expanded': open,
          'aria-controls': panelId,
          'aria-haspopup': 'dialog',
          onClick: () => setOpen((value) => !value),
        },
        open,
      )}
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={label}
          className={cn(
            'absolute top-full z-50 mt-2 max-w-[calc(100vw-24px)] animate-pop-in rounded-2xl border border-line bg-surface p-2 shadow-pop',
            align === 'start' ? 'left-0' : 'right-0',
            className,
          )}
        >
          {children(close)}
        </div>
      ) : null}
    </div>
  )
}

/** Space kept between a menu and the screen (or modal) edge, in px. */
const EDGE = 12

type MenuItemProps = {
  selected?: boolean
  onSelect: () => void
  children: ReactNode
}

/** A row inside a popover menu. */
export function PopoverItem({ selected, onSelect, children }: MenuItemProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-hover',
        selected && 'font-medium',
      )}
    >
      {children}
    </button>
  )
}
