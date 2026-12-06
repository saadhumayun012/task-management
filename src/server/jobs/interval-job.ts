import 'server-only'

const globalForJobs = globalThis as unknown as { jobs?: Map<string, NodeJS.Timeout> }
const jobs = (globalForJobs.jobs ??= new Map())

/**
 * Run `work` every `everyMs`, once per server process (hot reloads don't
 * stack copies), never overlapping a slow run with the next one.
 */
export function startIntervalJob(name: string, everyMs: number, work: () => Promise<unknown>) {
  if (jobs.has(name)) return

  let running = false
  const tick = async () => {
    if (running) return
    running = true
    try {
      await work()
    } catch (error) {
      console.error(`[${name}] failed`, error)
    } finally {
      running = false
    }
  }

  const timer = setInterval(tick, everyMs)
  timer.unref() // never keep the process alive just for this
  jobs.set(name, timer)
  void tick()
}
