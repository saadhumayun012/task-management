/**
 * Runs once when a server process starts. Background work lives here so it
 * is tied to the app's lifetime — no separate worker to deploy for one user.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { startTrashPurge } = await import('@/features/tasks/server/trash')
  startTrashPurge()
}
