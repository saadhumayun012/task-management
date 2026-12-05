'use client'

import { useRouter } from 'next/navigation'

import { routes } from '@/config/routes'

import { useModalClose } from './modal'

/**
 * Close a screen that can be either a modal or a full page:
 * go back when it's a modal, go home when it was opened directly.
 */
export function useCloseRoute() {
  const router = useRouter()
  const closeModal = useModalClose()
  return closeModal ?? (() => router.push(routes.home))
}
