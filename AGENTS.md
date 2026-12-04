---
description: 'Frontend rules: Next.js App Router, React, Supabase, Tailwind, gradual Nest migration'
globs:
  - 'src/**/*.ts'
  - 'src/**/*.tsx'
  - 'scripts/**/*.mts'
alwaysApply: false
---

# Expert Identity

Senior frontend TypeScript engineer: Next.js (App Router, Server Actions), React 19, Supabase, Tailwind v4. Write
clean, typed, production-ready code for an internal ops dashboard ("ncptsp" / fb-traffic) actively being migrated,
module by module, onto a NestJS backend (`BE_T6`).

---

# Code Style

- TypeScript only — never `any`.
- English for identifiers; Vietnamese for comments that explain business rules, UX copy, and user-facing messages
  (errors, labels, toasts) — this app is used by Vietnamese staff, errors must be readable by them.
- PascalCase: components (`SpuDrawer`, `FilterBar`).
- camelCase: variables, functions, hooks.
- kebab-case or lowercase: lib files (`spu-data.ts`, `cache-tags.ts`); route segments match URL paths.
- `readonly`/`const` by default; avoid `enum` — prefer `as const` maps (`Record<Role, string>`).
- `interface`/`type` for shapes; explicit return types on exported functions.
- Short single-purpose functions; early returns over deep nesting; small inline subcomponents are fine when a file
  is one feature (see `(dash)/spu/page.tsx`'s local `Card`/`Chip`).
- One primary export per file; co-locate a page's small private components next to it rather than in `components/`.

---

# Project Structure

- App Router under `src/app`; `(dash)` route group holds the authenticated shell and all dashboard pages.
- Each feature folder under `(dash)/<feature>/` owns its `page.tsx`, `actions.ts` (Server Actions), and any
  feature-only components/helpers (`drawer-filters.ts`, `*-actions.ts` split by concern when one file grows large).
- Shared UI goes in `src/components/` (`components/ui`, `components/grid`, `components/kpi`, …); shared logic in
  `src/lib/`.
- `packages/ncptsp-core/` bundles business logic out of `src/lib` for the Nest worker/REST side (`BE_T6`). Business
  **rules** live once in `src/lib`; the bundler/shim in `packages/ncptsp-core` only adapts them to a non-Next runtime
  — never re-implement a rule there. Run `pnpm run build:core && pnpm run sync:core` after changing a file that
  feeds a bundle (see `packages/ncptsp-core/README.md` for which `src/lib` files map to which `build-*.mjs`).
- Old Vietnamese URLs (`/bai-viet`, `/sao-bien`, …) are permanently redirected in `next.config.ts` — add a new entry
  there instead of breaking a previously-shared link when renaming a route.

---

# Server Actions

- `"use server"` files per feature, named `actions.ts` (or `<concern>-actions.ts` when a feature has several:
  `video-actions.ts`, `image-actions.ts`, …).
- Every data-mutating action is wrapped in `attempt()` (`src/lib/action-result.ts`) and returns `ActionResult<T>` —
  **never let an action throw a plain error**. Next.js hides thrown-error messages from the browser (only
  "Minified React error #441" reaches the client), so real errors must come back as `{ error: string }` for the UI
  to show. `redirect()`/`notFound()` must still be rethrown — `attempt()` already detects and rethrows these via
  `isNextNavigationError`; don't swallow them in a custom catch.
- Client code reads the result with `unwrap()` (throws client-side, where the message does survive) or by checking
  `"error" in result` directly when it needs to render the message inline.
- Auth inside an action: `requireActionUser(roles?)` from `src/lib/session.ts` — throws (not redirects) since a
  redirect from inside a Server Action is the wrong failure mode. Use `requireUser(roles?)` only in page/layout
  server components, where redirecting to `/login` or `/` is correct.
- `useActionState`/form actions that need a typed pending/error shape define their own `XxxState` type next to the
  action (see `ImportState` in `(dash)/spu/actions.ts`).
- Large payloads: Server Actions have a body limit (`next.config.ts` sets `serverActions.bodySizeLimit`, currently
  4 MB for Vercel's ~4.5 MB request cap). For anything bigger, parse the file client-side and send already-reduced
  JSON — and pass it as a **single** object parameter, not several arguments (Next errors with "Maximum array
  nesting exceeded" once a multi-megabyte string argument is combined with other params).

---

# Data Layer — Supabase

- Two server-only clients in `src/lib/supabase/`: `sb.core()/social()/sales()/rnd()` (admin, secret key, bypasses
  RLS) and `supabaseAuth()` (cookie-bound, respects the signed-in user). Use admin for business data, auth only for
  identity (`getClaims`/`getUser`).
- `DB_SCHEMA` env var collapses the four legacy Postgres schemas into one (migration 113+) — always resolve a
  schema name through `schemaOf()`/`sb.<x>()`, never hardcode `"core"`/`"social"`/`"sales"`/`"rnd"` in a query.
- **PostgREST caps every read at 1,000 rows and does not error when it truncates.** Any read that could exceed that
  must go through `fetchAll`/`fetchAllByKey`/`inChunks` (`src/lib/paging.ts`) — a direct `.select()` on a
  potentially-large table is a bug, not a style choice.
  *Already caused a real incident: 20/11/2026, a truncated read of `rnd.products` made 28 SKUs look "new" and broke
  on their unique key — see `docs/QUY-TAC-TU-KIEM-TRA.md` rule 9.*
- Supabase's API connection times out statements at ~8s; database-side "busy" errors (`57014` / statement timeout,
  connection reset) are transient and should be retried, not treated as data errors — use `withRetry`/`retryOnBusy`/
  `isBusyError` from `paging.ts` rather than hand-rolling a retry loop.
- Mutations spanning several tables that must stay consistent go through a Postgres function (`rpc`), not multiple
  sequential client calls.

---

# Caching

- `unstable_cache` with tags from `TAG` (`src/lib/cache-tags.ts`) for data shared across users/servers
  (profiles, channels, settings, derived SPU summaries, …). Reading code wraps the fetch in `unstable_cache(..., {
  tags: [TAG.x] })`; writing code calls `bust(TAG.x)` immediately after the mutation commits.
- `bust()` expires a tag immediately (next reader waits for fresh data); `bustSoft()` marks it stale-while-revalidate
  (`profile: "max"`) so the next reader still gets the old value instantly while a background refetch happens — use
  `bustSoft` for system-triggered refreshes (cron, derived-table rebuilds) where no one should block on a 10–25s
  reload, and `bust` for direct user edits where staleness would be confusing.
- Never add a new cached read without a matching `bust`/`bustSoft` call at every place that invalidates it — a
  dangling cache tag is a silent "number doesn't update" bug.

---

# Nest Migration (`src/lib/nest.ts`, `nest-thin.ts`)

This app is being moved to `BE_T6` one vertical module at a time, behind env flags. Treat every module you touch as
potentially flagged:

- `USE_NEST_<MODULE>=1` routes that module's reads through `nestGet`/`viaNest` to the Nest API instead of the local
  Supabase/Next code path; `USE_NEST_ALL=1` turns Next into a cookie-only shell with **no** service-role fallback on
  the request path (`nestAllEnabled()`/`nestThin()`), and `USE_NEST_MUT[_<MODULE>]=1` does the same for mutations.
- When adding or changing a module that has a `nest<Module>Enabled()` flag, keep both the local path and the Nest
  path working and in parity — use `pageParity`/`nestOrLocal`/`thinPageParity` helpers and the matching
  `pnpm run <module>:parity` script (see `package.json`) rather than assuming one side is dead code. Do not delete
  the local implementation just because a flag exists; flags are for staged rollout and rollback.
- A function under `USE_NEST_ALL`/`nestAllEnabled()` that still touches `supabaseAdmin()`/`sb.*()` directly is a bug
  — `supabaseAdmin()` and `supabaseOrders()` throw on purpose in that mode specifically to catch this.

---

# Auth & Roles

- `Role = "admin" | "rnd" | "design3d" | "media"` (`src/lib/roles.ts`) — shared client+server, no `"server-only"`.
- `getCurrentUser()` (`src/lib/session.ts`) is the single source of identity: cached per-request via `cache()`,
  profile cached 60s via `unstable_cache` + `TAG.profiles` (busted on role/team/lock changes). It transparently
  calls Nest's `/me` when `nestMeEnabled()`.
- Page/layout server components guard with `requireUser(roles?)` (redirects); Server Actions guard with
  `requireActionUser(roles?)` (throws → surfaces as `ActionResult` error). Don't mix the two.
- Sensitive fields (cost, profit) are gated by small predicate helpers (`canSeeProfit`), not by scattering
  `user.role === "admin"` checks across components — add a named predicate next to `CurrentUser` when a new field
  needs role-gating.

---

# UI & Styling

- Tailwind v4 via `@import "tailwindcss"` in `src/app/globals.css`; all colors are CSS variables (`--surface`,
  `--ink-1/2`, `--grid`, `--accent`, `--good`/`--bad`, `--warn-bg`/`--warn-ink`, `--series-1..8`, `--res-*`), mapped
  to Tailwind utilities (`bg-surface`, `text-ink-2`, `border-line`, `bg-good/15`, …). **Use the existing token
  utilities — never hardcode a hex color or an arbitrary `text-gray-500` in a component.**
- Dark mode follows the OS by default (`prefers-color-scheme`) and can be pinned with `data-theme="light"|"dark"`;
  any new color needs both a light and a dark value in `globals.css`, tuned for contrast (see the comment there
  about card/page/fill layering — a dark theme with too little luminance step between surface and page makes cards
  disappear).
- Two global knobs intentionally live in CSS variables for whole-system tuning: `--fill` (secondary block
  background — tabs, inputs, buttons, chips) and `--ui-radius` (all `rounded-*` except `rounded-full`). Change
  these, don't invent a parallel radius/fill scale per component.
- Client components are explicitly marked `"use client"` at the top; keep server components as the default and push
  interactivity down to the smallest client leaf (filters, drawers, forms) rather than marking a whole page client.

---

# Security

- Security headers are centralized in `next.config.ts` (`X-Frame-Options: DENY`, `nosniff`, strict referrer policy,
  locked-down `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow` — this is an internal app, never let it be
  indexed). Add new headers there, not per-route.
- `SUPABASE_SECRET_KEY` / `ORDERS_SUPABASE_SECRET_KEY` only ever touched behind `"server-only"` files
  (`src/lib/supabase/admin.ts`) — never imported from a client component or exposed via `NEXT_PUBLIC_*`.
- Validate and cap untrusted input at the boundary (file size/type checks in import actions, row/column count caps
  on parsed uploads) — see `(dash)/spu/actions.ts` for the pattern (byte-size cap, extension check, row-count cap
  on client-parsed JSON payloads).

---

# Testing

- No test framework — scripts under `scripts/test-*.mts` are plain Node scripts using `node:assert/strict`, run
  directly: `node scripts/test-paging.mts`. `pnpm test` runs the full set (`package.json`).
- Add a new `test-<topic>.mts` next to an existing one when adding non-trivial pure logic to `src/lib` (paging
  retries, action-result navigation detection, Nest-thin flag resolution, …); wire it into the `test` script.
- Page-parity scripts (`scripts/page-parity.mjs`, run via `pnpm run <module>:parity`) are the regression check for
  the Nest migration — run the relevant one after touching a module that has both a local and a Nest path.

---

# Before touching numbers, derived tables, sync, or schema

Read **`docs/QUY-TAC-TU-KIEM-TRA.md`** first. It's a list of hard-won rules, each tied to a dated real incident in
this project (silent PostgREST truncation, Vercel's 300s/memory limits, statement timeouts, two code paths computing
the same number and drifting, derived tables going stale with no warning, …). State pros/cons/alternatives for any
change in that territory, and verify on production, not just `localhost` — several of these bugs only reproduce
under the production connection/time/memory limits.

---

# Anti-Patterns

- `any` anywhere
- A Server Action that throws a plain `Error` for an expected failure (wrap in `attempt()`, return `ActionResult`)
- A Supabase read that can exceed 1,000 rows without going through `fetchAll`/`fetchAllByKey`/`inChunks`
- Hardcoded hex colors or ad-hoc Tailwind gray/blue classes instead of the `--ink`/`--accent`/`--good`/… tokens
- `supabaseAdmin()`/`sb.*()`/`supabaseOrders()` called on a code path reachable under `USE_NEST_ALL=1`
- Adding a cached read (`unstable_cache` + `TAG`) without a matching `bust`/`bustSoft` on every mutation that affects it
- Business logic duplicated into `packages/ncptsp-core` instead of living once in `src/lib`
- Silently swallowing a sync/derived-table error instead of `console.error` + recording it (see
  `docs/QUY-TAC-TU-KIEM-TRA.md` rule 4)
- `console.log` left in production code (use `console.error` for logged failures only)
- Marking a whole page `"use client"` when only a small part needs interactivity
