import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'

import { siteConfig } from '@/config/site'
import { themeBootScript } from '@/features/preferences/lib/theme'
import { cn } from '@/shared/lib/cn'

import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf9' },
    { media: '(prefers-color-scheme: dark)', color: '#111110' },
  ],
  colorScheme: 'light dark',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The boot script sets data-theme before React hydrates.
    <html lang="en" className={cn(inter.variable, 'h-full')} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  )
}
