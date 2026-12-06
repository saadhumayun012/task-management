import type { FiredReminder } from '../types'

/**
 * System notifications shown by the open page itself — no service worker,
 * no push server. They only appear while the app is open in a tab, which is
 * exactly when the alarm rings too.
 */

export const desktopNotificationsSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window

export type NotificationAccess = NotificationPermission | 'unsupported'

const CHANGE = 'notification-permission-change'

/**
 * The browser's permission as a store, for useSyncExternalStore. It follows
 * changes made in the address bar too (Permissions API), not only ours.
 */
export const notificationAccessStore = {
  subscribe(listener: () => void) {
    window.addEventListener(CHANGE, listener)
    let status: PermissionStatus | null = null
    navigator.permissions
      ?.query({ name: 'notifications' })
      .then((result) => {
        status = result
        status.addEventListener('change', listener)
      })
      .catch(() => {})
    return () => {
      window.removeEventListener(CHANGE, listener)
      status?.removeEventListener('change', listener)
    }
  },
  getSnapshot: (): NotificationAccess =>
    desktopNotificationsSupported() ? Notification.permission : 'unsupported',
  // Unknown on the server: render nothing that depends on it until hydrated.
  getServerSnapshot: (): NotificationAccess => 'unsupported',
}

/** Must be called from a click: browsers ignore permission requests without one. */
export async function requestNotificationAccess(): Promise<NotificationAccess> {
  if (!desktopNotificationsSupported()) return 'unsupported'
  const result = await Notification.requestPermission()
  window.dispatchEvent(new Event(CHANGE))
  return result
}

/** A sample, so you can see what a reminder will look like on this computer. */
export function showTestNotification() {
  if (!desktopNotificationsSupported() || Notification.permission !== 'granted') return false
  new Notification('Reminders are on', {
    body: 'This is how a reminder will appear on this computer.',
    icon: '/icon-192.png', // PNG: Linux notifications often skip SVG
    tag: 'test',
  })
  return true
}

export function showReminderNotification(reminder: FiredReminder, onClick: () => void) {
  if (!desktopNotificationsSupported() || Notification.permission !== 'granted') return null
  const notification = new Notification(reminder.title, {
    body: reminder.listName ? `Reminder · ${reminder.listName}` : 'Reminder',
    tag: reminder.id, // one per reminder, even across tabs
    icon: '/icon-192.png', // PNG: Linux notifications often skip SVG
    silent: true, // the in-app alarm is the sound
    requireInteraction: true,
  })
  notification.onclick = () => {
    window.focus()
    onClick()
    notification.close()
  }
  return notification
}
