import { Check } from 'lucide-react'

import { siteConfig } from '@/config/site'
import { AppLogo } from '@/shared/ui'

const SAMPLE_TASKS = [
  { title: 'Send the invoice', done: true },
  { title: 'Call the bank', time: '4 PM' },
  { title: 'Plan the weekend' },
] as const

/**
 * The left half of the sign-in screens on wide screens: what the app is,
 * at a glance. Always dark; a step lighter than the page in dark mode.
 */
export function AuthShowcase() {
  return (
    <aside className="flex w-[53%] shrink-0 flex-col justify-between bg-[#111111] px-14 py-11 text-[#fafaf9] max-lg:hidden dark:bg-surface">
      <div className="flex items-center gap-3">
        <AppLogo tone="light" className="size-9" />
        <span className="text-base font-semibold tracking-[-0.01em]">{siteConfig.name}</span>
      </div>

      <div className="flex flex-col gap-9">
        <p className="max-w-[460px] text-[44px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance">
          Everything you need to do. Nothing you don’t.
        </p>
        <ul aria-hidden className="flex max-w-[380px] flex-col gap-2.5">
          {SAMPLE_TASKS.map((task) => (
            <li
              key={task.title}
              className="flex items-center gap-3 rounded-[14px] bg-white/[0.06] px-4 py-[13px] text-sm"
            >
              {'done' in task ? (
                <span className="flex size-[18px] items-center justify-center rounded-full bg-[#fafaf9] text-[#111111]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              ) : (
                <span className="size-[18px] rounded-full border-[1.6px] border-white/35" />
              )}
              <span className={'done' in task ? 'text-white/45 line-through' : undefined}>
                {task.title}
              </span>
              {'time' in task ? (
                <span className="ml-auto text-xs text-white/45">{task.time}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-white/40">A calm place for your tasks.</p>
    </aside>
  )
}
