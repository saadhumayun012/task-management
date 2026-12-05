/**
 * Browser side of Web Push: the service worker and this device's subscription.
 * Everything here is a no-op on browsers that can't do push.
 */

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

function registerWorker() {
  return navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
}

export async function currentSubscription() {
  const registration = await registerWorker()
  return registration.pushManager.getSubscription()
}

function decodeKey(base64Url: string) {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

/** Ask for permission (must run from a click) and subscribe this device. */
export async function subscribe(publicKey: string) {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return null

  const registration = await registerWorker()
  await navigator.serviceWorker.ready
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(publicKey),
  })
}

/** The JSON shape the server stores. */
export function serialize(subscription: PushSubscription) {
  const json = subscription.toJSON()
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
  }
}
