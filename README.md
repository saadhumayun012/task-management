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

### Reminders

Reminders work **while the app is open in a browser tab** (a background tab is fine):

- When one is due, an **alarm rings** (Chime, Alarm clock or Bell, 30 s up to "until stopped")
  and a card appears with Snooze / Done / Stop.
- A **desktop notification** shows too, if allowed in Settings → Reminders.
- Nothing runs when the tab or browser is closed. Reminders that went off meanwhile wait in the
  bell inbox, and the next time you open the app it tells you how many you missed.

Browsers only play sound after you've clicked or typed on the page once.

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
│   ├── notifications/        Inbox, bell, reminder watcher, alarm sound, desktop notifications
│   ├── lists/                Create, rename, recolour and delete lists
│   ├── settings/             The Settings modal (sections compose other features' controls)
│   ├── preferences/          Account preferences, theme, timezone sync
│   ├── privacy/              The shield: hide the screen, with an optional PIN
│   ├── search/               Title search: /api/search route + search modal
│   └── tasks/
│       ├── components/       Client UI: rows, cards, view toolbar, trash
│       ├── screens/          Server components that load data and lay out a page
│       ├── server/           queries.ts (reads) · actions.ts (mutations) — server-only
│       ├── lib/              Pure logic: grouping, view state and filters, schemas
│       └── types.ts
│
├── shared/
│   ├── ui/                   Design-system primitives (Button, IconButton, Segmented…)
│   ├── hooks/                useDismiss
│   └── lib/                  cn, dates, action results, toast store
│
├── server/
│   ├── db/                   Drizzle client + schema (one file per domain)
│   └── auth/                 Better Auth instance + new-user provisioning
│
├── config/                   Validated env, routes, site metadata
├── instrumentation.ts        Starts the hourly Trash housekeeping job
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
- **Reminders.** Quick choices are counted from now ("In 30 min", "Tomorrow, 9 AM") and stored as
  fixed moments; only "At due time" is stored as an offset, so it follows the task when it moves. Wall-time → instant conversion happens in Postgres, in the
  timezone from the user's settings.
- **Deleting.** Delete is a soft delete into Trash (restore or delete forever). An hourly job moves
  completed tasks to Trash after the user's chosen period and empties Trash after the user's
  chosen number of days (15 by default; Settings → Trash).
- **Two kinds of settings.** Account preferences (week start, time format, default list,
  morning time, auto-delete) live in `user_settings`, so background jobs use them too. Device choices
  (theme, nav position) live in cookies, so a phone and a desktop can differ. The theme is applied
  by a tiny inline script before first paint, so there is no flash.
- **One task page, described by its URL.** List or grid, grouping (none, day, week, month, list)
  and filters (list, priority) all live in the query string, e.g. `/?view=grid&group=list&priority=high`.
  Back/forward and bookmarks just work; Settings only supplies the defaults.
- **Pure logic is tested.** Grouping, view state and reminder presets have unit tests next to them.
