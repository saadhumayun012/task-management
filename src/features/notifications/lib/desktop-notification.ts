import type { FiredReminder } from '../types'

/**
 * System notifications shown by the open page itself — no service worker,
 * no push server. They only appear while the app is open in a tab, which is
 * exactly when the alarm rings too.
 */

export const desktopNotificationsSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window

export function showReminderNotification(reminder: FiredReminder, onClick: () => void) {
  if (!desktopNotificationsSupported() || Notification.permission !== 'granted') return null
  const notification = new Notification(reminder.title, {
    body: reminder.listName ? `Reminder · ${reminder.listName}` : 'Reminder',
    tag: reminder.id, // one per reminder, even across tabs
    icon: '/icon.svg',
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
