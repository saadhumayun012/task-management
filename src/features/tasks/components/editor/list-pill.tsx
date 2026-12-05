'use client'

import { Check, Inbox } from 'lucide-react'

import { Popover, PopoverItem } from '@/shared/ui'

import type { ListSummary } from '../../types'
import { ListDot } from '../list-dot'
import { Pill } from './pill'

type ListPillProps = {
  listId: string | null
  lists: readonly ListSummary[]
  onChange: (listId: string | null) => void
}

export function ListPill({ listId, lists, onChange }: ListPillProps) {
  const current = lists.find((l) => l.id === listId) ?? null

  return (
    <Popover
      label="List"
      trigger={(props) => (
        <Pill {...props} empty={!current}>
          {current ? <ListDot color={current.color} className="size-2" /> : <Inbox aria-hidden />}
          {current?.name ?? 'Inbox'}
        </Pill>
      )}
    >
      {(close) => (
        <div className="flex w-52 flex-col">
          <PopoverItem
            selected={!current}
            onSelect={() => {
              onChange(null)
              close()
            }}
          >
            <Inbox className="size-4 text-ink-muted" aria-hidden />
            Inbox
            {!current ? <Check className="ml-auto size-4" aria-hidden /> : null}
          </PopoverItem>
          {lists.map((list) => (
            <PopoverItem
              key={list.id}
              selected={list.id === listId}
              onSelect={() => {
                onChange(list.id)
                close()
              }}
            >
              <span className="flex size-4 items-center justify-center">
                <ListDot color={list.color} className="size-2" />
              </span>
              <span className="truncate">{list.name}</span>
              {list.id === listId ? <Check className="ml-auto size-4" aria-hidden /> : null}
            </PopoverItem>
          ))}
        </div>
      )}
    </Popover>
  )
}
