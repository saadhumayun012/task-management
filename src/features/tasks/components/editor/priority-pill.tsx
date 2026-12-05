'use client'

import { Check, Flag } from 'lucide-react'

import { cn } from '@/shared/lib/cn'
import { Popover, PopoverItem } from '@/shared/ui'

import { PRIORITY_META, PRIORITY_ORDER } from '../../lib/priority'
import type { Priority } from '../../types'
import { Pill } from './pill'

type PriorityPillProps = {
  priority: Priority
  onChange: (priority: Priority) => void
}

export function PriorityPill({ priority, onChange }: PriorityPillProps) {
  const empty = priority === 'none'

  return (
    <Popover
      label="Priority"
      trigger={(props) => (
        <Pill {...props} empty={empty}>
          <Flag aria-hidden className={cn(!empty && PRIORITY_META[priority].iconClass)} />
          {empty ? 'Priority' : PRIORITY_META[priority].label}
        </Pill>
      )}
    >
      {(close) => (
        <div className="flex w-44 flex-col">
          {PRIORITY_ORDER.map((option) => (
            <PopoverItem
              key={option}
              selected={option === priority}
              onSelect={() => {
                onChange(option)
                close()
              }}
            >
              <Flag aria-hidden className={cn('size-4', PRIORITY_META[option].iconClass)} />
              {PRIORITY_META[option].label}
              {option === priority ? <Check className="ml-auto size-4" aria-hidden /> : null}
            </PopoverItem>
          ))}
        </div>
      )}
    </Popover>
  )
}
