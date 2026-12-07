# NotesApp

Draggable sticky notes, one private board per user. Live at https://notesapp.amanjain.dev.

- React 18 + Vite 5 single-page app, Stone theme with light and dark modes.
- Sign-in with Clerk.
- A Cloudflare Worker serves the app and the `/api/notes` API, which stores notes in Cloudflare D1.
- Per-user rate limits: 120 API requests and 10 new notes per minute.

## Run it locally

Needs Node 22.5+ (the Worker tests use `node:sqlite`) and a Clerk application (the free development instance is enough).

1. `npm install`
2. Get the keys from the [Clerk Dashboard](https://dashboard.clerk.com) → your application → **Configure → API keys**.
3. Create `.env.local` in the repo root (read by Vite, for the browser):
   ```
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```
4. Create `.dev.vars` in the repo root (read by `wrangler dev`, for the Worker):
   ```
   CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   CLERK_AUTHORIZED_PARTIES=http://localhost:5173,http://127.0.0.1:5173,http://localhost:8787,http://127.0.0.1:8787
   ```
   Both files are gitignored. The secret key goes only in `.dev.vars`; anything in a `VITE_` variable ends up in the public bundle.
5. `npm run dev`, then open http://localhost:5173.

`npm run dev` applies the database migrations to a local D1 (stored in `.wrangler/state`), then runs Vite on port 5173 and the Worker on port 8787. Vite forwards `/api` to the Worker. No Cloudflare account is needed for local work.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Local D1 migrations, then Vite + `wrangler dev` together |
| `npm test` | Vitest: UI tests (jsdom) and Worker API tests (real SQLite) |
| `npm run lint` | ESLint |
| `npm run build` | Production build into `dist/` |
| `npm run db:migrate:local` | Apply `migrations/` to the local D1 |
| `npm run db:migrate:remote` | Apply `migrations/` to the production D1 |
| `npm run deploy` | Build, then `wrangler deploy` |

## Deploy

Configuration is in `wrangler.jsonc` (repo root). Production keys come from the Clerk **production** instance, which shows `pk_live_...` and `sk_live_...` on the same API keys page.

| Value | Where it goes for production |
|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` (`pk_live_...`) | `.env.production.local` in the repo root (gitignored); `vite build` uses it instead of `.env.local` |
| `CLERK_PUBLISHABLE_KEY` (`pk_live_...`) | `wrangler.jsonc` → `vars` |
| `CLERK_SECRET_KEY` (`sk_live_...`) | `npx wrangler secret put CLERK_SECRET_KEY` (stored encrypted in Cloudflare, never in a file) |

Then:

```
npx wrangler login         # once
npm run deploy             # first run also creates the D1 database
npm run db:migrate:remote  # creates the notes table; run after any new migration
```

More detail, including push-to-deploy and rollback: [docs/cloudflare-migration.md](docs/cloudflare-migration.md).

## Layout

| Path | Contents |
|---|---|
| `src/` | The React app. `src/api/notes.js` is the API client. |
| `worker/` | The Worker: `index.js` (entry, Clerk auth) and `api.js` (routes, D1, rate limits). |
| `migrations/` | D1 schema. |
| `wrangler.jsonc` | Worker, assets, D1, rate-limit and domain config. |
