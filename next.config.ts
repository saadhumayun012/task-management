import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'
const isHttps = (process.env.BETTER_AUTH_URL ?? '').startsWith('https://')

/**
 * Content Security Policy, without nonces: Cache Components prerenders a
 * static shell, which a per-request nonce can't reach (see the Next CSP
 * guide). Inline scripts stay allowed for Next's own bootstrap and the theme
 * script; everything from other sites is refused.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Nobody can show the app inside their own page (clickjacking).
  "frame-ancestors 'none'",
  ...(isHttps ? ['upgrade-insecure-requests'] : []),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  // Only once the app is served over https: browsers then refuse plain http.
  ...(isHttps && !isDev
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
    : []),
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // No "N" badge on the page, and no "X-Powered-By: Next.js" header.
  devIndicators: false,
  poweredByHeader: false,
  // Dev only: open the dev server from a phone on the same Wi-Fi (http://192.168.x.x:3000).
  allowedDevOrigins: ['192.168.*.*'],
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  async redirects() {
    // The old Overview page lives on as the grid, grouped by list.
    return [{ source: '/tiles', destination: '/?view=grid&group=list', permanent: true }]
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
