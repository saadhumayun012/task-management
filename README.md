# Tasks

A calm, minimal personal task manager: capture fast, give it a date and a reminder, never forget.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 ·
PostgreSQL 18 · Drizzle ORM · Better Auth · Zod · Vitest

## Getting started

```bash
cp .env.example .env          # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm install
npm run db:up                 # Postgres in Docker on port 5433
npm run db:migrate
npm run dev                   # http://localhost:3000 → create your account
```

After your account exists, set `ALLOW_SIGN_UP=false` in `.env`. This is a single-owner app.

### Reminders and push notifications

Reminders always appear in the in-app inbox (the bell), and open tabs update live. To also get
**system notifications when the app is closed**, add Web Push keys to `.env`:

```bash
npx web-push generate-vapid-keys   # → VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
```

Then turn on **Alerts on this device** in Notifications. A small dispatcher started from
`src/instrumentation.ts` checks for due reminders every 15 s, so the app must run as a long-lived
Node server (`next start`, Docker, a VM) — not serverless. Browsers only allow push on HTTPS or
`localhost`, so serve the app over HTTPS when other devices on the network use it.

## Scripts

| Script                      | What it does                                 |
| --------------------------- | -------------------------------------------- |
| `npm run dev`               | Dev server                                   |
| `npm run check`             | Typecheck + lint + format check + unit tests |
| `npm test`                  | Unit tests (Vitest)                          |
| `npm run format`            | Prettier (with Tailwind class sorting)       |
| `npm run db:generate`       | Create a migration from schema changes       |
| `npm run db:migrate`        | Apply migrations                             |
| `npm run db:studio`         | Browse the database                          |
| `npm run db:up` / `db:down` | Start / stop Postgres                        |

## Project structure

Code is organised **by feature**, not by file type. A feature owns its UI, server code and logic;
anything used by more than one feature lives in `shared/`.

```
src/
├── app/                      Routing only — thin pages that compose feature screens
│   ├── (app)/                Signed-in area (shell + nav)
│   ├── (auth)/               Sign in / sign up
│   └── api/auth/             Better Auth handler
│
├── features/
│   ├── auth/                 Session helpers, auth forms, browser client
│   ├── navigation/           Floating pill nav, movable position (top/bottom/left/right)
│   ├── notifications/        Inbox, bell, live reminder watcher, Web Push + dispatcher
│   ├── preferences/          Timezone sync (server needs to know the user's "today")
│   └── tasks/
│       ├── components/       Client UI: rows, groups, quick add, tiles
│       ├── screens/          Server components that load data and lay out a page
│       ├── server/           queries.ts (reads) · actions.ts (mutations) — server-only
│       ├── lib/              Pure logic: grouping, natural-language parser, schemas
│       └── types.ts
│
├── shared/
│   ├── ui/                   Design-system primitives (Button, IconButton, Segmented…)
│   ├── hooks/                useHotkey, useDismiss
│   └── lib/                  cn, dates, action results, toast store
│
├── server/
│   ├── db/                   Drizzle client + schema (one file per domain)
│   └── auth/                 Better Auth instance + new-user provisioning
│
├── config/                   Validated env, routes, site metadata
├── instrumentation.ts        Starts the reminder dispatcher with the server
└── proxy.ts                  Optimistic auth redirect (Next 16 "middleware")
```

### Conventions

- **Server/client boundary is explicit.** Server-only modules import `server-only`; server
  actions live in `server/actions.ts`; client components are marked `'use client'` and kept small.
- **Every action re-checks the user.** `requireUser()` is the real gate. `proxy.ts` is only a fast
  redirect. Queries always filter by `userId`.
- **Actions return `ActionResult`.** Expected failures come back as data, not exceptions.
- **Optimistic UI.** Mutations apply instantly via `useOptimistic`. Ids are generated on the
  client so the optimistic row and the saved row are the same row.
- **Design tokens, not hex.** Colours, shadows and motion live in `app/globals.css`. Components use
  semantic classes (`bg-canvas`, `text-ink-muted`), so dark mode is a token swap.
- **Dates.** Due date (`date`) and time (`time`) are stored separately, so all-day tasks never
  shift with timezones. "Today" is computed in the user's timezone.
- **Reminders.** "30 min before" is stored as an offset and follows the due date when it moves;
  "pick a time" is a fixed moment. Wall-time → instant conversion happens in Postgres, in the
  timezone from the user's settings.
- **Pure logic is tested.** Grouping and the quick-add parser have unit tests next to them.
