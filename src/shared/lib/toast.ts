/**
 * A minimal toast store. Any client code can call `toast(...)`; the single
 * <Toaster /> in the app shell subscribes and renders.
 */
export type ToastAction = { label: string; onClick: () => void }

export type Toast = {
  id: number
  message: string
  action?: ToastAction
  tone?: 'default' | 'danger'
}

type Listener = (toasts: readonly Toast[]) => void

const DURATION_MS = 5000
const MAX_VISIBLE = 3

/** One stable empty array, so React sees the same server snapshot every render. */
const NO_TOASTS: readonly Toast[] = []

let toasts: readonly Toast[] = NO_TOASTS
let nextId = 1
const listeners = new Set<Listener>()

function emit() {
  for (const listener of listeners) listener(toasts)
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

export function toast(input: Omit<Toast, 'id'>) {
  const id = nextId++
  toasts = [...toasts, { ...input, id }].slice(-MAX_VISIBLE)
  emit()
  setTimeout(() => dismissToast(id), DURATION_MS)
  return id
}

export const toastStore = {
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => toasts,
  getServerSnapshot: () => NO_TOASTS,
}
