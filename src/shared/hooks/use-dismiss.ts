'use client'

import { useEffect, type RefObject } from 'react'

/** Close a floating element on outside pointer-down or Escape. */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onDismiss: () => void,
) {
  useEffect(() => {
    if (!open) return

    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onDismiss()
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // Consume it: an Escape that closes a popover must not also close
      // the dialog underneath it.
      event.preventDefault()
      event.stopPropagation()
      onDismiss()
    }

    document.addEventListener('pointerdown', onPointerDown)
    // Capture phase, so this runs before a <dialog> reacts to the key.
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [ref, open, onDismiss])
}
