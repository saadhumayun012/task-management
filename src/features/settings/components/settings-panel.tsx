'use client'

import {
  Bell,
  CircleUser,
  List,
  Palette,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'

import type { ListWithCount } from '@/features/lists/server/queries'
import { cn } from '@/shared/lib/cn'
import { IconButton, useCloseRoute } from '@/shared/ui'

import {
  AccountSection,
  AppearanceSection,
  GeneralSection,
  ListsSection,
  RemindersSection,
} from './sections'

type SettingsPanelProps = {
  lists: ListWithCount[]
  account: { name: string; email: string }
}

const SECTIONS = [
  { key: 'general', label: 'General', icon: SlidersHorizontal },
  { key: 'appearance', label: 'Appearance', icon: Palette },
  { key: 'reminders', label: 'Reminders', icon: Bell },
  { key: 'lists', label: 'Lists', icon: List },
  { key: 'account', label: 'Account', icon: CircleUser },
] as const satisfies readonly { key: string; label: string; icon: LucideIcon }[]

type SectionKey = (typeof SECTIONS)[number]['key']

/** Every change saves on its own. Nothing to submit, nothing to lose. */
export function SettingsPanel({ lists, account }: SettingsPanelProps) {
  const close = useCloseRoute()
  const [section, setSection] = useState<SectionKey>('general')
  const current = SECTIONS.find((s) => s.key === section)!

  return (
    <div className="flex flex-col">
      <header className="flex items-center justify-between px-7 pt-6 pb-2 max-sm:px-5">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">Settings</h2>
        <IconButton label="Close" onClick={close} className="-mr-2">
          <X aria-hidden />
        </IconButton>
      </header>

      <div className="flex gap-6 px-5 pb-6 max-sm:flex-col max-sm:gap-2 max-sm:px-3">
        <nav
          aria-label="Settings sections"
          className="flex shrink-0 flex-col gap-0.5 max-sm:-mx-3 max-sm:flex-row max-sm:overflow-x-auto max-sm:px-3 sm:w-40"
        >
          {SECTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={key === section ? 'page' : undefined}
              onClick={() => setSection(key)}
              className={cn(
                'flex h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors [&_svg]:size-4',
                key === section
                  ? 'bg-sunken font-medium text-ink'
                  : 'text-ink-muted hover:bg-hover hover:text-ink',
              )}
            >
              <Icon aria-hidden strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </nav>

        <section
          aria-label={current.label}
          className="min-h-[340px] min-w-0 flex-1 animate-fade-in max-sm:min-h-0 max-sm:px-2"
          key={section}
        >
          {section === 'general' ? <GeneralSection lists={lists} /> : null}
          {section === 'appearance' ? <AppearanceSection /> : null}
          {section === 'reminders' ? <RemindersSection /> : null}
          {section === 'lists' ? <ListsSection lists={lists} /> : null}
          {section === 'account' ? <AccountSection {...account} /> : null}
        </section>
      </div>
    </div>
  )
}
