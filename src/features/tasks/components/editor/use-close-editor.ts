'use client'

import { useRouter } from 'next/navigation'

import { routes } from '@/config/routes'
import { useModalClose } from '@/shared/ui'

/** Close the editor: go back when it's a modal, go home when it's a full page. */
export function useCloseEditor() {
  const router = useRouter()
  const closeModal = useModalClose()
  return closeModal ?? (() => router.push(routes.home))
}
