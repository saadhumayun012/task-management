/**
 * Tiny typed event bus for UI intents that cross feature boundaries
 * (e.g. the nav's "+" asking the task composer to open) without the
 * features importing each other.
 */
type AppEvents = {
  'compose-task': undefined
}

export function emitAppEvent<K extends keyof AppEvents>(name: K, detail?: AppEvents[K]) {
  window.dispatchEvent(new CustomEvent(`app:${name}`, { detail }))
}

export function onAppEvent<K extends keyof AppEvents>(
  name: K,
  handler: (detail: AppEvents[K]) => void,
) {
  const listener = (event: Event) => handler((event as CustomEvent<AppEvents[K]>).detail)
  window.addEventListener(`app:${name}`, listener)
  return () => window.removeEventListener(`app:${name}`, listener)
}
