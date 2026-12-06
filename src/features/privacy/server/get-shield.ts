import 'server-only'

import type { ShieldState } from '../lib/shield'
import { getShieldLock } from './lock'

export async function getShieldState(): Promise<ShieldState> {
  const { locked, hasPin, pinReset } = await getShieldLock()
  return { locked, hasPin, pinReset }
}
