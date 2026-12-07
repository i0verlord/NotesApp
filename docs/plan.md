# NotesApp: Clerk auth, rate limiting, top nav, Stone theme

## Context

NotesApp is a React 18 + Vite 5 SPA with draggable sticky notes, deployed as a Cloudflare Worker at `notesapp.amanjain.dev`. Notes live in Cloudflare D1 behind a Worker API. Appwrite is gone, and none of its old data was migrated (decision, 2026-12-06).

Decisions so far:
- **Palette:** Tailwind Stone. Light: 900 button, 700 pressed, 500 icons, 300 border, 100 background, 50 cards. Dark mirrors it: 100 button, 300 pressed, 500 icons, 700 border, 900 background, 950 cards.
- **Theme:** follows the OS by default; the nav button overrides it and the choice is remembered.
- **Note cards:** the theme never changes a note's colours. Notes use the yellow, green, blue and purple swatches only (no white or black option). New notes default to yellow.
- **Rate limiting:** enforced in the Worker API, per Clerk user.
- **Git:** one `main` branch, one commit per step. Nothing is pushed or deployed without asking.

## Done

- **Phase 1: theme and nav** (`ce6c0aa`). Stone tokens, nav bar (NotesApp on the left), notes canvas below the nav.
- **Phase 2: Clerk** (`f0079f8`, `4136d4b`, `b87ee85`). A signed-out gate with Clerk's sign-in card centred over blurred sample notes; sign-up is in the same card. Signed in, the UserButton shows. Theme button, dark theme, and a Clerk card themed for each mode. Note cards keep their colours in both themes.
- **Phase 3: Worker API on D1, with rate limiting** (`1565a7f`). Details below.

## Phase 3 (done): what was built

**Files:**

| File | What it does |
|---|---|
| `wrangler.jsonc` (repo root) | Worker config: entry point, static assets, the D1 binding, the two rate limiters, production `vars`, the custom domain. |
| `worker/index.js` | Entry point. Sends `/api/*` to the API (with Clerk auth), everything else to the built SPA. |
| `worker/api.js` | The `/api/notes` routes, D1 queries and rate-limit checks. |
| `worker/api.test.js` | 7 tests against real SQLite loaded with the real migration. |
| `migrations/0001_notes.sql` | The `notes` table and its `(user_id, created_at)` index. |
| `src/api/notes.js` | Browser client: `list/create/update/delete`, sends the Clerk token, throws `RateLimitError` on 429. |
| `src/components/Toast.jsx` | "Slow down. Try again in Ns." |
| `.dev.vars` (repo root, gitignored) | Local secrets for `wrangler dev`. |

**API:**
- **Routes:** `GET /api/notes`, `POST /api/notes`, `PATCH /api/notes/:id`, `DELETE /api/notes/:id`.
- **Auth:** `@clerk/backend` `authenticateRequest` checks the `Authorization: Bearer` session token and the allowed origins (`CLERK_AUTHORIZED_PARTIES`). No valid session: 401.
- **Rate limit:** `API_LIMITER` allows 120 requests per 60 s on every route; `CREATE_LIMITER` allows 10 creates per 60 s. Both are keyed by Clerk `userId`. Over the limit: `429 {error:"rate_limited"}` with `Retry-After: 60`. The windows are fixed per minute and counted per Cloudflare location, so a burst across a window boundary can let a few extra through. That is fine for stopping abuse.
- **Ownership:** every query runs `WHERE user_id = ?`, so another user's note looks the same as a missing one (404). Only `body`, `colors` and `position` are accepted from the client, each a string of at most 20,000 characters.

**Dev loop:** `npm run dev` creates `dist/` if needed, applies migrations to the local D1, then runs Vite (port 5173) and `wrangler dev` (port 8787) together. Vite proxies `/api` to the Worker. Local D1 lives in `.wrangler/state` and needs no Cloudflare login.

**Verified (2026-12-07):** lint, 12 tests and the build pass. In the browser as the Clerk test user: create, edit, recolour, drag and delete all survive a reload from local D1; a burst of creates gets 429 after 10 and the toast shows with no phantom note; no token gets 401; a missing or foreign note gets 404.

## Keys and secrets: where each one goes

All Clerk keys come from the **Clerk Dashboard** (https://dashboard.clerk.com): open the NotesApp application, then **Configure → API keys**.
- **Development** instance: `pk_test_…` and `sk_test_…`. These are what local dev uses today.
- **Production** instance: switch the instance picker at the top of the dashboard to **Production** (the first time, Clerk asks for the domain `notesapp.amanjain.dev` and lists DNS records to add in Cloudflare). The same API keys page then shows `pk_live_…` and `sk_live_…`.

| Value | Secret? | Read by | Local dev | Production |
|---|---|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` (`pk_…`) | No | The browser bundle, baked in by `vite build` | `.env.local` | `.env.production.local` (new, gitignored by `*.local`). Vite uses it for `vite build` and it overrides `.env.local`, so the live key ships instead of the test key. |
| `CLERK_PUBLISHABLE_KEY` (`pk_…`, same value as above) | No | The Worker | `.dev.vars` | `wrangler.jsonc` → `vars` (safe to commit). |
| `CLERK_SECRET_KEY` (`sk_…`) | **Yes** | The Worker only | `.dev.vars` | `npx wrangler secret put CLERK_SECRET_KEY`, run from the repo root. It prompts for the value and stores it encrypted on the Worker in Cloudflare. **Never** put it in `wrangler.jsonc`, any `VITE_` variable, or git. |
| `CLERK_AUTHORIZED_PARTIES` | No | The Worker | `.dev.vars` (localhost and 127.0.0.1, ports 5173 and 8787) | `wrangler.jsonc` → `vars` (already `https://notesapp.amanjain.dev`). |

`.dev.vars` sits next to `wrangler.jsonc` in the repo root, one `KEY=value` per line, and `wrangler dev` loads it automatically. It overrides `vars` locally.

Cleanup: `CLERK_SECRET_KEY` is also in `.env.local`, where nothing reads it (Vite only exposes `VITE_` variables). Delete that line; `.dev.vars` is its only home locally.

## Phase 4 (done): docs and cleanup

- `README.md` rewritten: local setup, where each key goes, scripts, deploy, layout.
- `docs/cloudflare-migration.md` rewritten for Worker + D1 + Clerk: architecture, status of the old audit findings, keys, first deploy, push-to-deploy, rollback.
- Deleted `.env.test` (old Appwrite values) and the duplicate `CLERK_SECRET_KEY` line in `.env.local`.
- Vite favicon replaced with a NotesApp sticky-note icon; unused `react.svg` removed.
- Second-user isolation is covered by the Worker tests; a browser check with a second user is in the deploy checklist.

## Status (2026-12-07): live

- **Deployed** at https://notesapp.amanjain.dev (Worker version `d45e6b9a`). `main` pushed.
- Clerk production instance for `notesapp.amanjain.dev`: DNS, SSL and mail all complete.
- D1 `notesapp` (`343c0b86-fcb1-492e-972c-e07aeb26fe86`) created by the first deploy, migration `0001_notes.sql` applied; the ID is now pinned in `wrangler.jsonc`.
- Checked live: `/api/notes` without a token returns 401, `/` and unknown paths return the app, the bundle carries the `pk_live_` key.
- Open: `http://` is served instead of redirected. Turn on Cloudflare → `amanjain.dev` → SSL/TLS → Edge Certificates → **Always Use HTTPS**.
- Not yet checked: a real sign-in and note round-trip in a browser on the live site.

## First production deploy (needs you)

1. `npx wrangler login` (already done on this machine).
2. Create the Clerk production instance for `notesapp.amanjain.dev` and add the DNS records Clerk lists in Cloudflare as **DNS only**. Then get the production keys (see above). Put `pk_live_…` in `.env.production.local` as `VITE_CLERK_PUBLISHABLE_KEY` and in `wrangler.jsonc` `vars` as `CLERK_PUBLISHABLE_KEY`.
3. `npx wrangler secret put CLERK_SECRET_KEY` and paste `sk_live_…`.
4. `npm run deploy`. `wrangler.jsonc` has no `database_id`, so the first deploy provisions the remote D1 database.
5. `npm run db:migrate:remote` straight after, to create the `notes` table. The API returns 500 until this runs. If Wrangler asks for a `database_id`, copy it from `npx wrangler d1 list` into `wrangler.jsonc`.
6. Open `https://notesapp.amanjain.dev`, sign in, and create a note.
