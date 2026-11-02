# ADR-001: Alpha platform stack

**Status:** `alpha-decision` — accepted  
**Decision date:** 2 November 2026  
**Applies to:** V1 Alpha until superseded by another accepted ADR  
**Owns:** hosting, relational data, authentication, private media, and migration boundaries  
**Reads with:** [Platform MVP PRD](PRD-PLATFORM-MVP.md), [data model](DATA-MODEL.md), [cost model](COST-MODEL.md)

## Decision

FizzRanked V1 Alpha will use this stack:

```text
applications/functions   Vercel
relational database      Neon Postgres
authentication           Better Auth on the same Neon database
private media            Cloudflare R2
schema/query layer        Drizzle ORM plus checked-in SQL migrations
workspace                TypeScript + pnpm + Turborepo
```

This is an accepted architecture decision, not a shortlist. Implementation spikes validate configuration and browser behavior; they do not select a different provider. A provider changes only through a new ADR with concrete evidence that the selected component cannot satisfy an Alpha requirement.

## Product-scale assumption

FR Studio and Cloud Lab are private backend tools for **one to three trusted operators** during Alpha. They are not creator SaaS products.

Therefore Alpha has:

- one shared FizzRanked control plane;
- no organizations or workspaces;
- no team invitations;
- no per-level collaborator ACL;
- no creator subscription or Pro entitlement;
- no operator billing or seat-management model;
- one small operator allowlist, with `OPERATOR` and `ADMIN` access.

The player-facing frontend remains independent of that assumption. Private challenge links, guest play, accounts, runs, and score claims are designed for many players without granting access to Studio or Cloud Lab.

## Responsibility map

| Component | Owns | Does not own |
|---|---|---|
| Vercel | Four web deployments, Cloud API/auth functions, TLS, previews, environment wiring, cacheable immutable bootstrap responses | Video upload or playback bytes, durable relational state, long-running media work |
| Neon Postgres | Accounts, operator grants, asset metadata, mutable projects, immutable versions, challenge access, runs, claims, events, audit | Video/MIDI bytes, browser session presentation, caches |
| Better Auth | Credential handling, account linking, verification, session creation/rotation/expiry, auth cookies | FizzRanked operator authorization, challenge authorization, level lifecycle, score ownership |
| Cloudflare R2 | Private source video, playback video, source MIDI, optional immutable annotation exports | User identity, permissions, signed-URL decisions, level metadata |
| FizzRanked Cloud API | Authorization, direct-upload grants, signed playback grants, compilation, launch checks, run verification, transactions | Long-lived media proxying, client-only trust decisions |

## Vercel deployment shape

One monorepo produces independently deployable Vercel projects:

```text
studio.fizzranked.com     FR Studio; operator-only
lab.fizzranked.com        Cloud Lab; operator-only
fizzranked.com            player-facing frontend
play.fizzranked.com       optional stripped runtime host
api.fizzranked.com        Cloud API and Better Auth handlers
```

`apps/api` is a separate deployment boundary even if its endpoints are implemented with the same Next.js/standard `Request` and `Response` primitives as the web apps. All database writes and privileged reads go through it.

Vercel Functions must never proxy uploaded or played video. They authorize a single object operation; the browser transfers bytes directly to or from R2.

## Neon Postgres shape

Alpha uses one production Postgres database and one logical application schema. Better Auth and FizzRanked domain tables share the database so account creation, guest-run claiming, operator authorization, and audit can participate in normal relational transactions.

Rules:

- use the serverless-compatible Neon connection path supported by the deployed runtime;
- place the production database near the API region;
- use pooled/runtime credentials for requests and a separate migration credential for deploys;
- never expose a database URL to a browser;
- use Drizzle as the typed query layer, not as the domain model;
- check every migration into the repository and apply it in CI/deployment, never at request startup;
- use Neon preview branches only as disposable deployment databases, never as production truth.

The exact table contract is in [DATA-MODEL.md](DATA-MODEL.md).

## Better Auth boundary

Better Auth uses the Drizzle Postgres adapter and the same Neon database. The installed Better Auth version is pinned. Its generated schema is checked into the migration history.

Alpha customizes the four core physical table names to avoid ambiguous generic names:

```text
auth_users
auth_sessions
auth_accounts
auth_verifications
```

Better Auth remains the sole writer of credential, provider-token, verification, and session-secret fields. FizzRanked code may join an authenticated user id to product tables but must not recreate login, password hashing, reset, session rotation, or OAuth logic.

FizzRanked operator authorization is intentionally separate in `operator_access`. A valid Better Auth session proves identity; it does not prove Studio or Cloud Lab permission.

The organization plugin, admin plugin, two-factor plugin, passkeys, and social providers are not Alpha dependencies. They may be added only when a concrete login policy requires them.

## Cloudflare R2 boundary

R2 uses private buckets and S3-compatible signed operations:

1. the API authenticates and authorizes the request;
2. the API creates or verifies an `assets` row;
3. the API returns a short-lived presigned `PUT` or `GET` for one object key;
4. the browser transfers bytes directly with R2;
5. the API verifies object metadata and marks the asset ready.

Rules:

- buckets are private;
- R2 credentials exist only in server environments;
- a presigned URL is never stored in Postgres, logs, analytics, or audit payloads;
- playback responses must support HTTP range requests;
- object keys are opaque and contain no email address or raw invite secret;
- asset identity is a database UUID plus a verified SHA-256 hash;
- permanent public URLs are not used for private challenges;
- upload and playback grants expire quickly and are scoped to one operation and one key.

## Canonical data placement

| Data | Canonical home |
|---|---|
| Mutable authoring project | Postgres `studio_projects` |
| Immutable playable level | Postgres `level_versions.geometry_jsonb` plus SHA-256 |
| Optional annotation export | R2, treated as a mirror verified by the database hash |
| Video and MIDI bytes | Private R2 objects referenced by `assets` |
| Auth/session records | Better Auth tables in Postgres |
| Raw run envelope and verified result | Postgres `runs` |

The runtime loads one complete immutable level version. Alpha does not normalize individual MIDI notes into database rows and does not use R2 as the only home of canonical geometry.

## Explicit non-selections

These are not Alpha dependencies:

- Supabase;
- Firebase, Firestore, or Convex;
- Clerk or Auth.js;
- Vercel Blob;
- S3 as the primary media store;
- Redis, Kafka, a workflow service, or a message queue;
- Kubernetes or a persistent application server;
- a GPU/model host;
- an analytics warehouse;
- a separate database per surface.

[STACK-OPTIONS.md](STACK-OPTIONS.md) preserves the evaluated alternatives and fallback reasoning. It no longer represents an open selection.

## Validation gates

P1 must prove the selected stack with small end-to-end tests:

1. Vercel deployments from the monorepo import the same contracts and scorer build.
2. Neon + Drizzle apply and roll forward migrations in a preview branch.
3. Better Auth creates a session accepted across the intended FizzRanked subdomains.
4. Server authorization rejects a signed-in player without active `operator_access` from Studio and Lab APIs.
5. R2 accepts direct browser upload with CORS and a short-lived signed `PUT`.
6. R2 serves private H.264/AAC playback with signed `GET` and range seeking.
7. An expired or revoked challenge cannot obtain a new playback URL.
8. A canonical JSONB level round-trips without changing its validated SHA-256.
9. A guest run can be atomically claimed after Better Auth account creation.

A failed gate creates an implementation issue. It changes the provider only when a new ADR demonstrates that the provider—not the implementation—is incompatible with a required behavior.

## Conditions that justify revisiting the stack

- measured function duration or media-processing requirements require a long-running worker;
- R2 cannot provide reliable seek behavior under the selected private-delivery flow;
- a verified Better Auth incompatibility blocks the required shared-session or account-claim flow;
- database workload or regulatory requirements outgrow the selected Neon plan/region;
- public distribution changes the video delivery and rights model materially;
- operator count and collaboration needs make organizations and per-level ACL real product requirements.

Cost alone should be evaluated against [COST-MODEL.md](COST-MODEL.md) before reopening a component.

## Source notes

Provider behavior was reviewed 2 November 2026:

- [Better Auth database model](https://better-auth.com/docs/concepts/database) — core tables, generated Drizzle schema, migrations, custom names, and UUID configuration.
- [Better Auth installation](https://better-auth.com/docs/installation) — Drizzle/Postgres adapter and auth route setup.
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) — single-object signed operations and expiry.
- [Neon Vercel-managed integration](https://neon.com/docs/guides/vercel-managed-integration) — environment injection and preview branches.
- [Vercel Functions](https://vercel.com/docs/functions) — application function deployment model.
