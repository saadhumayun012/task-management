/**
 * npm run db:backup:neon
 *
 * A full copy of the Neon database in backups/ (git-ignored), made with
 * pg_dump from the local Docker container, so nothing needs installing.
 * The password goes in as an environment variable, never on a command line.
 *
 * Restore into Neon (careful: replaces what's there):
 *   docker compose exec -T -e PGPASSWORD=... db pg_restore --clean --if-exists \
 *     --no-owner -h <direct host> -U neondb_owner -d neondb < backups/<file>.dump
 */
import { spawn } from 'node:child_process'
import { createWriteStream, mkdirSync, statSync } from 'node:fs'

const raw = process.env.NEON_DATABASE_URL
if (!raw) {
  console.error('NEON_DATABASE_URL is not set in .env')
  process.exit(1)
}

// The direct host, not the pooler: pg_dump wants one long session.
const url = new URL(raw.replace('-pooler.', '.'))
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
const file = `backups/neon-${stamp}.dump`
mkdirSync('backups', { recursive: true })

const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: url.pathname.slice(1),
  PGSSLMODE: 'require',
  PGCHANNELBINDING: 'require',
}
const passed = [
  'PGHOST',
  'PGPORT',
  'PGUSER',
  'PGPASSWORD',
  'PGDATABASE',
  'PGSSLMODE',
  'PGCHANNELBINDING',
]

const dump = spawn(
  'docker',
  [
    'compose',
    'exec',
    '-T',
    ...passed.flatMap((name) => ['-e', name]),
    'db',
    'pg_dump',
    '--format=custom',
    '--no-owner',
  ],
  { env, stdio: ['ignore', 'pipe', 'inherit'] },
)
dump.stdout.pipe(createWriteStream(file, { mode: 0o600 }))
dump.on('close', (code) => {
  if (code !== 0) {
    console.error(`pg_dump failed (exit ${code}); ${file} is incomplete`)
    process.exit(code ?? 1)
  }
  console.log(`Saved ${file} (${Math.round(statSync(file).size / 1024)} KB)`)
})
