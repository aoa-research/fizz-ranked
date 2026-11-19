# Beta web product surfaces archive

**Status:** `beta-archive`  
**Frozen:** 19 November 2026  
**Reason:** play and operator surfaces move to a Rust desktop app. Vercel keeps only the public marketing landing at `apps/web`.

## Archive rule

Everything listed here is frozen evidence of the former Next.js product UI. It is not part of the live Vercel deploy, the desktop client, or the Alpha acceptance gate.

Do not restore these apps to `apps/*` or the pnpm workspace without an explicit product decision. Internal language such as “MVP screen,” “player site,” or “Cloud Lab” is historical.

## What stayed live

| Path | Role |
|---|---|
| [`apps/web`](../../apps/web) | Marketing home + early-access subscribe API for `fizzranked.com` |

## Archived from `apps/web`

Former player/operator routes and helpers that are no longer routed:

| Path | Former role |
|---|---|
| [`apps-web/app/sign-in`](apps-web/app/sign-in) | Placeholder sign-in |
| [`apps-web/app/sign-up`](apps-web/app/sign-up) | Placeholder sign-up |
| [`apps-web/app/profile`](apps-web/app/profile) | Placeholder profile |
| [`apps-web/app/runs`](apps-web/app/runs) | Placeholder runs list |
| [`apps-web/app/internal`](apps-web/app/internal) | Operator shortcuts |
| [`apps-web/components/PageShell.tsx`](apps-web/components/PageShell.tsx) | App-route shell |
| [`apps-web/components/SiteFooter.tsx`](apps-web/components/SiteFooter.tsx) | App-route footer |
| [`apps-web/components/NewsletterForm.tsx`](apps-web/components/NewsletterForm.tsx) | Alternate subscribe form |
| [`apps-web/lib/asu-alpha.ts`](apps-web/lib/asu-alpha.ts) | Fixture copy for placeholder pages |

## Archived Next.js apps

Moved out of the workspace so they are not built or deployed:

| Path | Former role | Former port |
|---|---|---|
| [`studio`](studio) | Authoring desk placeholders | 3001 |
| [`cloud-lab`](cloud-lab) | Operator lab placeholders | 3002 |
| [`runtime-host`](runtime-host) | Play runtime host placeholder | — |

`node_modules` folders under these trees are local install leftovers and must not be committed.

## Related backend (still in workspace)

`apps/api` and `packages/{auth,db,email}` remain in the monorepo for subscribe/auth infrastructure. They are not product pages. Revisit when the desktop client needs cloud account APIs.
