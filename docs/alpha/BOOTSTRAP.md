# Alpha infrastructure bootstrap

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Owns:** live account/resource inventory for P1 cloud foundation  
**Reads with:** [ADR-001](ADR-001-PLATFORM-STACK.md), [CLOUDFLARE-LOCKDOWN.md](CLOUDFLARE-LOCKDOWN.md), [DATA-MODEL.md](DATA-MODEL.md)

## Live resources

| System | Resource | Status |
|---|---|---|
| Neon | Project `fizz-ranked` (IDs in Neon dashboard / local `.env.local` only) | ready |
| Neon schema | `auth_*`, `profiles`, `operator_access`, `assets` migrated | ready |
| Cloudflare R2 | `fizz-ranked-alpha-media`, `fizz-ranked-alpha-exports` private; `r2.dev` off; CORS allowlisted | ready |
| Cloudflare Email | Domain `fizzranked.com` onboarded; transactional from `notifications@fizzranked.com` (auth stays `login@`); SPF/DKIM/DMARC applied | ready |
| Cloudflare zone | `fizzranked.com` active on account | ready |
| Vercel | Project `fizz-ranked` (web: `apps/web`) on AOA Research | ready — https://www.fizzranked.com (From: notifications@; login@ auth-only) |
| Better Auth | Package `@fizzranked/auth` + `/api/auth/*` on `apps/api` | code ready |
| Local secrets | `.env.local` (gitignored) | ready |

## Monorepo shape (P1 slice)

```text
apps/api              Cloud API + Better Auth routes + /api/health
packages/db           Drizzle schema + migrations
packages/auth         Better Auth config (custom auth_* table names)
packages/email        Cloudflare Email Sending REST adapter
```

Remaining PRD surfaces and DATA-MODEL tables are sequenced in [MVP-BUILD-SUITE.md](MVP-BUILD-SUITE.md). That document owns build order and file ownership. It does not reopen product scope.

## Verify locally

```bash
pnpm systems:check
pnpm db:migrate
pnpm --filter @fizzranked/api dev
# open http://localhost:3000/api/health
```

## Newsletter env

Homepage signup (`POST /api/subscribe` on `apps/web`) stores subscribers in Neon and sends notification + welcome mail via Cloudflare Email Sending.

Set in the Vercel project (**Production** and **Preview**) for `apps/web`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon HTTP connection for `newsletter_subscribers` and `level_leaderboard_runs` |
| `CF_ACCOUNT_ID` | Cloudflare account for Email Sending API |
| `CF_EMAIL_API_TOKEN` | Cloudflare API token with Email Sending send |
| `AUTH_EMAIL_FROM` | Product/transactional from (default `FizzRanked <notifications@fizzranked.com>`); keep `login@` for auth only |
| `NEWSLETTER_NOTIFY_TO` | Internal signup alert recipient (default `business@fizzranked.com`) |
| `NEWSLETTER_HASH_SALT` | Salt mixed into stored subscriber IP hashes (optional; default in code) |

Mirror the same keys in local `.env.local` for dev. See repo root `.env.example`.

## Operator leftovers (not agent tracks)

1. Cloudflare account **2FA** on `admin@aoa.capital`, then enforce 2FA. Still open. `enforce_twofactor` is false.
2. Workers **`usage_block`** at $15. A `#billing:edit` token is valid, and Workers Paid is active. `POST /accounts/{id}/billing/spend-policies` still returns HTTP 404 / code 1003, which Cloudflare also uses when the account is not allowlisted. Set Budget alerts at $10 and $25 until that changes. See [CLOUDFLARE-LOCKDOWN.md](CLOUDFLARE-LOCKDOWN.md).
3. Push `.env.local` keys into the Vercel project under **AOA Research** (include newsletter vars above).
4. Point `api.fizzranked.com` (then studio, lab, play, apex) at Vercel when those deploys exist.
5. Bootstrap `ADMIN` is seeded: `admin@aoa.capital` in `operator_access`. Credentials live in gitignored `.bootstrap-admin.txt`. Rotate after first real login.
