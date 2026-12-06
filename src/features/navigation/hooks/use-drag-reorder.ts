'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

/** How far the pointer must move before a press becomes a drag, in px. */
const DRAG_THRESHOLD = 6

type Drag = {
  key: string
  pointerId: number
  startX: number
  startY: number
  /** Where inside the item it was grabbed, along the bar. */
  grab: number
  vertical: boolean
  moved: boolean
  pointer: number
}

/**
 * Press and drag an item along a row (or column) to move it. A press that
 * doesn't move stays a normal click; a drag never clicks.
 *
 * Items need `data-key` and the `itemProps(key)` handlers; the container
 * gets `containerRef`.
 */
export function useDragReorder<K extends string>(order: K[], onChange: (next: K[]) => void) {
  const containerRef = useRef<HTMLElement>(null)
  const [items, setItems] = useState(order)
  const [dragging, setDragging] = useState<K | null>(null)
  const drag = useRef<Drag | null>(null)
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  // A new order from outside (another tab saved one) wins when idle.
  const [lastOrder, setLastOrder] = useState(order)
  if (order !== lastOrder) {
    setLastOrder(order)
    if (!dragging) setItems(order)
  }

  const element = (key: string) =>
    containerRef.current?.querySelector<HTMLElement>(`[data-key="${key}"]`) ?? null

  /** Keep the dragged item under the pointer; layout offsets ignore transforms. */
  function follow() {
    const d = drag.current
    const el = d && element(d.key)
    const box = containerRef.current?.getBoundingClientRect()
    if (!d || !el || !box) return
    const home = d.vertical ? box.top + el.offsetTop : box.left + el.offsetLeft
    const shift = d.pointer - d.grab - home
    el.style.translate = d.vertical ? `0 ${shift}px` : `${shift}px 0`
  }

  // After a swap re-renders the bar, the item's home moved: follow again.
  useLayoutEffect(follow, [items])

  function onMove(event: PointerEvent) {
    const d = drag.current
    if (!d || event.pointerId !== d.pointerId) return
    if (!d.moved) {
      if (Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < DRAG_THRESHOLD) return
      d.moved = true
      setDragging(d.key as K)
    }
    event.preventDefault()
    d.pointer = d.vertical ? event.clientY : event.clientX
    follow()

    // Where would the item's centre land among the others?
    const el = element(d.key)
    const box = containerRef.current?.getBoundingClientRect()
    if (!el || !box) return
    const size = d.vertical ? el.offsetHeight : el.offsetWidth
    const center = d.pointer - d.grab + size / 2
    const others = itemsRef.current.filter((key) => key !== d.key)
    const index = others.filter((key) => {
      const other = element(key)
      if (!other) return false
      const start = d.vertical ? box.top + other.offsetTop : box.left + other.offsetLeft
      return start + (d.vertical ? other.offsetHeight : other.offsetWidth) / 2 < center
    }).length
    if (itemsRef.current.indexOf(d.key as K) !== index) {
      const next = [...others]
      next.splice(index, 0, d.key as K)
      itemsRef.current = next
      setItems(next)
    }
  }

  function onUp(event: PointerEvent) {
    const d = drag.current
    if (!d || event.pointerId !== d.pointerId) return
    drag.current = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    if (!d.moved) return
    const el = element(d.key)
    if (el) el.style.translate = ''
    setDragging(null)
    // The release would also click whatever is under it: swallow that click.
    // (No click follows some releases, e.g. off the bar: stop waiting then.)
    const swallow = (click: MouseEvent) => {
      click.preventDefault()
      click.stopPropagation()
    }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, true), 0)
    onChange(itemsRef.current)
  }

  function itemProps(key: K) {
    return {
      'data-key': key,
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (event.button !== 0 || drag.current) return
        const box = containerRef.current
        const el = event.currentTarget
        const vertical = !!box && getComputedStyle(box).flexDirection === 'column'
        const rect = el.getBoundingClientRect()
        const pointer = vertical ? event.clientY : event.clientX
        drag.current = {
          key,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          grab: pointer - (vertical ? rect.top : rect.left),
          vertical,
          moved: false,
          pointer,
        }
        window.addEventListener('pointermove', onMove, { passive: false })
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
      },
      // Links and images would start the browser's own drag-and-drop.
      onDragStart(event: DragEvent) {
        event.preventDefault()
      },
    }
  }

  return { containerRef, items, dragging, itemProps }
}
