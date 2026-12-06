import { requireOpenUser } from '@/features/privacy/server/lock'

import { SearchPanel } from '../components/search-panel'

export async function SearchScreen() {
  if (!(await requireOpenUser())) return null
  return <SearchPanel />
}
