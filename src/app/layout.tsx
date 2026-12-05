import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'

import { siteConfig } from '@/config/site'
import { cn } from '@/shared/lib/cn'

import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
}

export const viewport: Viewport = {
  themeColor: '#fafaf9',
  colorScheme: 'light',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={cn(inter.variable, 'h-full')}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  )
}
