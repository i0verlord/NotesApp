# Security audit, 2026-12-07

Scope: the whole repo (git history included), the shipped bundle, dependencies, and the Worker API. Checked against the local site and the live deploy at `notesapp.amanjain.dev`.

## Secrets and leaks

| Check | Result |
|---|---|
| `.env*`, `.dev.vars`, keys or certificates ever committed (all branches, all history) | None |
| Real secret values in history (`sk_live_`/`sk_test_` keys, Appwrite keys, private keys, GitHub tokens, AWS keys) | None. Only `sk_test_...` / `sk_live_...` placeholders in the docs. |
| Old Appwrite project/database IDs in history | None |
| Secrets in the built bundle (`dist/`) | None. The only env value inlined is `VITE_CLERK_PUBLISHABLE_KEY`, which is public by design. |
| Local secret files ignored by git | `.dev.vars`, `.env.local`, `.env.production.local`, `.wrangler/` all ignored. |
| Values committed on purpose | The Clerk `pk_live_` key and the D1 database ID in `wrangler.jsonc`. Neither grants access on its own. |
| Production secret | `CLERK_SECRET_KEY` is a Worker secret in Cloudflare, not in any file. |

## Findings

### Fixed in this pass

1. **The API also accepted Clerk's `__session` cookie (CSRF risk), medium severity.** `authenticateRequest` falls back to the cookie when there is no `Authorization` header. A browser attaches that cookie by itself, so a page on another `amanjain.dev` subdomain (same-site, so `SameSite=Lax` doesn't stop it) could have created or deleted notes as the signed-in user. Fix: `worker/index.js` now requires a `Bearer` header; the app always sends one. Verified locally: a cookie-only request gets 401, and the normal app flow still works.
2. **A malformed `%` escape in a note ID returned 500, low severity.** `decodeURIComponent` threw. It now returns 404. There's a new test in `worker/api.test.js`.

### Open, recommended

3. **No cap on notes per user, low to medium.** The create limit (10 per minute) still allows about 14,000 notes a day, at up to 60 KB each, per account. Suggest a per-user cap (for example 500 notes) checked on POST.
4. **No security headers on the site, low.** There's no `X-Content-Type-Options`, `Referrer-Policy` or framing protection. Suggest a `public/_headers` file (Workers static assets support it). Add a full CSP only after testing it with Clerk's scripts and frames.
5. **The request body is read before it's validated, low.** `request.json()` reads the whole body; field length is checked afterwards. This only matters for signed-in, rate-limited users. Suggest rejecting `content-length` over about 64 KB.
6. **Dev tooling has known vulnerabilities, medium on a developer machine.** `npm audit` reports 9 issues (3 critical, 2 high, 4 moderate), all in Vite 5, Vitest 2, esbuild and their dependencies. The shipped code has 0 (`npm audit --omit=dev`). The esbuild one lets any website read responses from a running dev server. Fix: upgrade to Vite 8, Vitest 5 and `@vitejs/plugin-react` 6, as its own change.
7. **The rate limits are approximate, accepted.** Workers Rate Limiting counts per Cloudflare location with fixed one-minute windows. That's good enough for stopping abuse.

### Checked, no issue

- **SQL injection:** every query uses bound parameters. The only interpolated text is column names from a fixed allow-list.
- **Access control:** every query is scoped by `user_id`. Another user's note gets 404, and tests cover this.
- **Input:** only `body`, `colors` and `position` are accepted, each a string of at most 20,000 characters. Client-sent `id` and `user_id` are ignored.
- **Token audience:** `authorizedParties` rejects tokens issued for other origins.
- **CORS:** no CORS headers, so other origins can't read API responses.
- **Errors:** responses carry only an error code. Stack traces go to Worker logs, without note contents.
- **Transport:** HTTPS is enforced (`http://` redirects with 301).
- **Clerk:** the production instance has verified DNS, SSL and mail. The test user (`+clerk_test`) exists only in the development instance.

## Dead code

Checked every export, module, CSS selector, CSS variable and dependency against its uses.

- **Removed:** `@testing-library/jest-dom` and `@testing-library/user-event`. Nothing imports them and there's no test setup file.
- **Kept after checking:**
  - `ApiError` and `palettes`: used inside their own files.
  - `ThemedClerkProvider`: imported with an explicit `.jsx` extension.
  - `fakeData`: the sign-in backdrop.
  - All CSS selectors.
  - `@types/react` and `@types/react-dom`: editor type hints in a JS project.
- **Earlier passes removed:** the Appwrite code and package, `react.svg`, `vite.svg`, `.env.test`.
