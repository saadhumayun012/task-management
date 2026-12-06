'use client'

import { useRouter } from 'next/navigation'
import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react'

import { cn } from '@/shared/lib/cn'

const ModalCloseContext = createContext<(() => void) | null>(null)

/**
 * Close the surrounding modal, or `null` when rendered as a full page —
 * lets the same content work in both places.
 */
export function useModalClose() {
  return use(ModalCloseContext)
}

type RouteModalProps = {
  label: string
  children: ReactNode
  className?: string
}

/**
 * A modal that *is* a route: opened by navigating to its URL, closed by
 * going back. Built on native <dialog>, which gives focus trapping and the
 * top layer for free. Escape is handled here, not by the browser: Chrome
 * stops sending a cancellable "cancel" after a few in a row, which left
 * modals open.
 */
export function RouteModal({ label, children, className }: RouteModalProps) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => router.back(), [router])

  // Layout effect: Next hides a closed route instead of unmounting it, and the
  // dialog must leave the top layer *before* it's hidden — then reopening
  // runs this again, with fresh focus.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    // The browser would focus the first button (usually Close) and ring it.
    // Start on the panel instead, unless a field asked for focus.
    const preferred = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? cardRef.current
    preferred?.focus({ preventScroll: true })

    // Freeze the page behind the modal.
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
      dialog.close()
    }
  }, [])

  function onBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onKeyDown={(event) => {
        // A popover or a field that used Escape already called preventDefault.
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.preventDefault()
        close()
      }}
      onCancel={(event) => {
        // Let the router close it, so history stays in step with the UI.
        event.preventDefault()
        close()
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:animate-fade-in backdrop:bg-canvas/70 backdrop:backdrop-blur-[3px]"
    >
      <div
        onClick={onBackdropClick}
        className="flex h-full items-start justify-center overflow-y-auto px-4 pt-[8vh] pb-16 max-sm:px-0 max-sm:pt-[6vh] max-sm:pb-0"
      >
        <ModalCloseContext value={close}>
          <div
            ref={cardRef}
            tabIndex={-1}
            className={cn(
              'w-full max-w-[600px] animate-pop-in rounded-3xl border border-line bg-surface shadow-modal outline-none max-sm:min-h-full max-sm:rounded-b-none',
              className,
            )}
          >
            {children}
          </div>
        </ModalCloseContext>
      </div>
    </dialog>
  )
}

/** The same frame, inline — for the full-page version of a modal route. */
export function PageCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[600px] rounded-3xl border border-line bg-surface shadow-float',
        className,
      )}
    >
      {children}
    </div>
  )
}
