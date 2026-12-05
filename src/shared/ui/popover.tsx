'use client'

import { useCallback, useId, useRef, useState, type ReactNode } from 'react'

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
  const panelId = useId()
  const close = useCallback(() => setOpen(false), [])

  useDismiss(rootRef, open, close)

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
          id={panelId}
          role="dialog"
          aria-label={label}
          className={cn(
            'absolute top-full z-50 mt-2 animate-pop-in rounded-2xl border border-line bg-surface p-2 shadow-pop',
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
