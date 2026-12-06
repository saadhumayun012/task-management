'use client'

import {
  Bell,
  CircleUser,
  List,
  Palette,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'

import type { ListWithCount } from '@/features/lists/server/queries'
import { ShieldSection } from '@/features/privacy/components/shield-settings'
import { useShield } from '@/features/privacy/components/shield-provider'
import { cn } from '@/shared/lib/cn'
import { IconButton, useCloseRoute } from '@/shared/ui'

import {
  AccountSection,
  AppearanceSection,
  GeneralSection,
  ListsSection,
  RemindersSection,
  TrashSection,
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
  { key: 'shield', label: 'Shield', icon: Shield },
  { key: 'trash', label: 'Trash', icon: Trash2 },
  { key: 'account', label: 'Account', icon: CircleUser },
] as const satisfies readonly { key: string; label: string; icon: LucideIcon }[]

type SectionKey = (typeof SECTIONS)[number]['key']

/** Every change saves on its own. Nothing to submit, nothing to lose. */
export function SettingsPanel({ lists, account }: SettingsPanelProps) {
  const close = useCloseRoute()
  const { pinReset } = useShield()
  // After "Forgot PIN", open where the new PIN is set.
  const [section, setSection] = useState<SectionKey>(pinReset ? 'shield' : 'general')
  const current = SECTIONS.find((s) => s.key === section)!

  return (
    <div className="flex flex-col" data-tour="settings-panel">
      <header className="flex items-center justify-between px-7 pt-6 pb-2 max-sm:px-5">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">Settings</h2>
        <IconButton label="Close" onClick={close} className="-mr-2">
          <X aria-hidden />
        </IconButton>
      </header>

      <div className="flex gap-6 px-5 pb-6 max-sm:flex-col max-sm:gap-2 max-sm:px-3">
        <nav
          aria-label="Settings sections"
          className="flex shrink-0 flex-col gap-0.5 max-sm:flex-row max-sm:justify-between sm:w-40"
        >
          {SECTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={key === section ? 'page' : undefined}
              title={label}
              data-tour={`settings-tab-${key}`}
              onClick={() => setSection(key)}
              className={cn(
                'relative flex h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors [&_svg]:size-4',
                // Phones: all six fit as icons; the open one's name is the heading below.
                'max-sm:size-10 max-sm:justify-center max-sm:rounded-xl max-sm:px-0 max-sm:[&_svg]:size-5',
                key === section
                  ? 'bg-sunken font-medium text-ink'
                  : 'text-ink-muted hover:bg-hover hover:text-ink',
              )}
            >
              <Icon aria-hidden strokeWidth={1.8} />
              <span className="max-sm:sr-only">{label}</span>
              {key === 'shield' && pinReset ? (
                <span
                  aria-label="Set a new PIN"
                  className="size-1.5 rounded-full bg-danger max-sm:absolute max-sm:top-2 max-sm:right-2"
                />
              ) : null}
            </button>
          ))}
        </nav>

        <section
          aria-label={current.label}
          className="min-h-[340px] min-w-0 flex-1 animate-fade-in max-sm:min-h-0 max-sm:px-2"
          key={section}
        >
          <h3 className="pt-3 pb-1 text-[15px] font-semibold sm:hidden">{current.label}</h3>
          {section === 'general' ? <GeneralSection lists={lists} /> : null}
          {section === 'appearance' ? <AppearanceSection /> : null}
          {section === 'reminders' ? <RemindersSection /> : null}
          {section === 'lists' ? <ListsSection lists={lists} /> : null}
          {section === 'shield' ? <ShieldSection /> : null}
          {section === 'trash' ? <TrashSection /> : null}
          {section === 'account' ? <AccountSection {...account} /> : null}
        </section>
      </div>
    </div>
  )
}
