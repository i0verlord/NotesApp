# NotesApp on Cloudflare: Worker + D1 + Clerk

Target: `https://notesapp.amanjain.dev`, served by one Cloudflare Worker that also serves the built SPA.
First written 2026-12-06 as a Vercel → Cloudflare plan around Appwrite. Rewritten 2026-12-07 after the move to Clerk auth and D1; the Appwrite and `cf` CLI steps are gone.

## 1. How it fits together

```
browser ──► notesapp.amanjain.dev (Worker "notesapp")
              ├─ /api/*  → worker/index.js → Clerk session check → worker/api.js → D1 "notesapp"
              └─ else    → static files from dist/ (unknown paths fall back to index.html)
browser ──► Clerk (sign-in UI and session tokens)
```

- **Config:** `wrangler.jsonc` in the repo root holds the entry point, the assets directory, the `DB` binding, the two rate limiters, production `vars`, and the custom domain.
- **Auth:** the browser sends the Clerk session token as `Authorization: Bearer`. The Worker verifies it with `@clerk/backend` and checks the request came from an allowed origin (`CLERK_AUTHORIZED_PARTIES`).
- **Data:** table `notes` (`migrations/0001_notes.sql`). Every query is scoped to the Clerk `userId`.
- **Rate limits:** Workers Rate Limiting bindings keyed by `userId`: `API_LIMITER` 120 requests per minute, `CREATE_LIMITER` 10 new notes per minute. Over the limit the API returns 429 with `Retry-After: 60` and the app shows a toast.

## 2. State of the old audit findings

| # | Finding (2026-12-06) | Now |
|---|---|---|
| 1 | Appwrite collection world-writable | **Fixed.** Appwrite is gone; the API requires a Clerk session and scopes every query to its user. |
| 2 | Offline fallback overwrote cached notes | **Fixed.** Persistence waits until loading finishes; the cache is per user. |
| 3 | `local-*` notes never sync | **Partly.** A note created while the API is down still stays local. Edits to it are kept locally; nothing uploads it later. |
| 4 | Unhandled rejection in `Color.jsx` | **Fixed.** Awaited, with a toast when no note is selected. |
| 5 | Payloads logged to the console | **Fixed.** Went with the Appwrite code. |
| 6 | Branding leftovers | **Fixed.** Title, favicon, package name, README. |
| 7 | Toolchain two majors behind (Vite 5, Vitest 2) | **Open.** Not needed to launch. |
| 8 | One networked smoke test | **Fixed.** 5 UI tests with Clerk mocked, 7 Worker API tests on real SQLite. |

The old Vercel URL was already returning `DEPLOYMENT_NOT_FOUND`, and `amanjain.dev` is already on Cloudflare DNS, so this is a fresh launch with no cutover.

## 3. Keys and secrets

All Clerk keys come from the [Clerk Dashboard](https://dashboard.clerk.com) → NotesApp → **Configure → API keys**. The development instance gives `pk_test_` / `sk_test_`; the production instance gives `pk_live_` / `sk_live_`.

| Value | Secret? | Local dev | Production |
|---|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | No | `.env.local` | `.env.production.local` for local deploys; a build variable in Workers Builds (§6) |
| `CLERK_PUBLISHABLE_KEY` | No | `.dev.vars` | `wrangler.jsonc` → `vars` |
| `CLERK_SECRET_KEY` | **Yes** | `.dev.vars` | `npx wrangler secret put CLERK_SECRET_KEY` |
| `CLERK_AUTHORIZED_PARTIES` | No | `.dev.vars` | `wrangler.jsonc` → `vars` (already set) |

`.env.local`, `.env.production.local` and `.dev.vars` are all gitignored. A Worker secret set with `wrangler secret put` stays on the Worker across deploys; set it again only to rotate it.

## 4. First deploy

Steps marked **(you)** need your accounts.

1. **(you) Clerk production instance.** In the Clerk Dashboard, switch NotesApp to **Production** and give it the domain `notesapp.amanjain.dev`. Clerk then lists DNS records (a CNAME for `clerk.notesapp.amanjain.dev` and a few for email). Add each one in Cloudflare → `amanjain.dev` → DNS as **DNS only** (grey cloud): Clerk can't issue its certificates through Cloudflare's proxy. If Google or other social sign-in is turned on, production also needs your own OAuth client credentials for each provider.
2. **Keys.** Put `pk_live_...` in `.env.production.local` as `VITE_CLERK_PUBLISHABLE_KEY` and in `wrangler.jsonc` → `vars` as `CLERK_PUBLISHABLE_KEY`.
3. **Secret.** `npx wrangler secret put CLERK_SECRET_KEY`, paste `sk_live_...`. On a brand-new Worker this command offers to create it first; say yes.
4. **Deploy.** `npm run deploy`. With no `database_id` in `wrangler.jsonc`, the first deploy creates the D1 database and binds it. It also creates the DNS record and certificate for `notesapp.amanjain.dev`.
5. **Schema.** `npm run db:migrate:remote` straight away. The API returns 500 until the `notes` table exists. Then copy the database ID from the output into the `d1_databases` entry in `wrangler.jsonc`.

Done on 2026-12-07: database `343c0b86-fcb1-492e-972c-e07aeb26fe86`, ID pinned in `wrangler.jsonc`. Also turn on **Always Use HTTPS** (Cloudflare → `amanjain.dev` → SSL/TLS → Edge Certificates); without it `http://` serves the page instead of redirecting.
6. **Verify.**
   - `curl -i https://notesapp.amanjain.dev/api/notes` returns 401.
   - `/` returns the app; `/does-not-exist` returns `index.html` with 200.
   - In a browser: sign in, then create, edit, recolour, drag and delete a note; reload and check it persisted. Sign in as a second user and check the board is empty.

## 5. Later deploys

- Code only: `npm run deploy`.
- New migration file in `migrations/`: `npm run db:migrate:remote` **before** `npm run deploy`, and keep migrations additive so the old Worker keeps working in between.

## 6. Push-to-deploy (optional)

Cloudflare dashboard → Workers & Pages → `notesapp` → Settings → Build → connect `i0verlord/NotesApp`, branch `main`.

- Build command: `npm run build`
- Deploy command: `npx wrangler d1 migrations apply notesapp --remote && npx wrangler deploy`
- Build variable: `VITE_CLERK_PUBLISHABLE_KEY` = `pk_live_...`
- Preview builds for other branches: turn them off. They would share the production database.

The Worker's runtime secret (`CLERK_SECRET_KEY`) is already on the Worker from §4 step 3, so the build doesn't need it.

## 7. Rollback

- **Bad release:** Workers & Pages → `notesapp` → Deployments → roll back, or `npx wrangler rollback`. Rollback restores code and config, not data.
- **Bad data:** D1 Time Travel restores the database to any minute in the last 30 days (7 on the free plan): `npx wrangler d1 time-travel restore notesapp --timestamp=<ISO time>`.
- **Take the site down:** remove the custom domain from the Worker.

## 8. Vercel cleanup (you)

- Delete the NotesApp project in Vercel, or disconnect its Git repository, so `vercel[bot]` stops creating GitHub deployments.
- Optionally delete the stale GitHub `Production` environment that Vercel created.

## 9. Later

1. Upgrade the toolchain: Vite 8, Vitest 5, `@vitejs/plugin-react` 6. This also clears the dev-only `npm audit` findings.
2. Upload `local-*` notes once the API is reachable again (finding 3).
