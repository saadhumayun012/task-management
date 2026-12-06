'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * While a modal <dialog> is open, the browser shows it above everything else
 * and makes the rest of the page inert — even popovers can't sit on top.
 * So anything that must stay visible and clickable (toasts, alarms) is
 * rendered *inside* the open modal when there is one, and in <body> otherwise.
 */

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] })
  return () => observer.disconnect()
}

// The privacy shield, when up, sits above every other modal: alarms go on top of it.
const getHost = () =>
  document.querySelector<HTMLElement>('dialog[open][data-shield]') ??
  document.querySelector<HTMLElement>('dialog[open]') ??
  document.body
const getServerHost = () => null

export function TopLayer({ children }: { children: ReactNode }) {
  const host = useSyncExternalStore(subscribe, getHost, getServerHost)
  return host ? createPortal(children, host) : null
}
