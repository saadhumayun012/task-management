/**
 * Theme is a per-device choice (a phone may follow the system while the
 * desktop stays light), so it lives in a cookie rather than the account.
 * A tiny inline script applies it before first paint — no flash.
 */

export const THEMES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEMES)[number]

export const THEME_COOKIE = 'theme'
const ONE_YEAR = 60 * 60 * 24 * 365

/** Runs in <head> before the page paints. Kept dependency-free and tiny. */
export const themeBootScript = `(function(){try{
var d=document.documentElement,m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(system|light|dark)/),
q=matchMedia('(prefers-color-scheme: dark)');d.dataset.themePref=m?m[1]:'system';
function a(){var p=d.dataset.themePref;d.dataset.theme=p==='system'?(q.matches?'dark':'light'):p}
a();q.addEventListener('change',a);window.__applyTheme=a}catch(e){}})()`

const CHANGE_EVENT = 'themechange'

export function setThemePreference(preference: ThemePreference) {
  document.cookie = `${THEME_COOKIE}=${preference}; path=/; max-age=${ONE_YEAR}; samesite=lax`
  document.documentElement.dataset.themePref = preference
  ;(window as unknown as { __applyTheme?: () => void }).__applyTheme?.()
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** For useSyncExternalStore. */
export const themeStore = {
  subscribe(listener: () => void) {
    window.addEventListener(CHANGE_EVENT, listener)
    return () => window.removeEventListener(CHANGE_EVENT, listener)
  },
  getSnapshot(): ThemePreference {
    const value = document.documentElement.dataset.themePref
    return THEMES.includes(value as ThemePreference) ? (value as ThemePreference) : 'system'
  },
  getServerSnapshot: (): ThemePreference => 'system',
}
