# Platform MVP stack decision and evaluated alternatives

**Status:** `alpha-reference`  
**Date:** 2 November 2026  
**Decision owner:** [ADR-001: Alpha platform stack](ADR-001-PLATFORM-STACK.md)

**Implementation model:** [DATA-MODEL.md](DATA-MODEL.md)  
**Cost model:** [COST-MODEL.md](COST-MODEL.md)

The selection is closed: Vercel applications/functions, Neon Postgres, Better Auth, and private Cloudflare R2 media. This document preserves why those choices beat the alternatives; it is not an open provider shortlist.

## 1. Accepted stack

The best balance for the current MVP is:

```text
workspace       pnpm workspaces + Turborepo
language        TypeScript end to end
web apps        React + Next.js, separate Vercel projects
runtime UI      shared React/canvas package, plus stripped runtime host
API             dedicated Node/TypeScript app using standard Request/Response handlers
database        Neon Postgres
query/schema    Drizzle ORM + SQL migrations
auth            Better Auth backed by the same Postgres
media           private Cloudflare R2 bucket with presigned PUT/GET URLs
canonical level Postgres JSONB + SHA-256, exportable immutable JSON artifact
email           transactional email adapter; provider selected during auth spike
tests           unit/golden tests + Playwright end-to-end
hosting         Vercel for apps/API; Neon and R2 remain explicit service boundaries
```

Why this fits:

- one language and shared types across five deployables;
- independently deployable surfaces without independent data models;
- server and browser can import the exact same scorer;
- Postgres transactions fit invite redemption, immutable versions, and one-time run claims;
- JSONB holds a complete level naturally without a table row per note;
- R2 supports S3-style presigned direct upload/download and currently publishes zero direct egress fees;
- no Kubernetes, Redis, queue, GPU, or persistent media server is needed.

## 2. Database shape

### Accepted: relational control plane plus JSONB level artifacts

The complete contract is [DATA-MODEL.md](DATA-MODEL.md). Its Alpha inventory is:

```text
auth_users
auth_sessions
auth_accounts
auth_verifications
profiles
operator_access
assets
levels
studio_projects
compile_runs
level_versions
level_version_reviews
rights_attestations
challenges
challenge_access_grants
guest_sessions
runs
run_claims
product_events
audit_events
idempotency_keys
```

Store canonical geometry on the immutable version:

```text
level_versions
  id
  level_id
  version_number
  schema_version
  geometry_jsonb
  geometry_sha256
  compiler_version
  scorer_version
  validation_jsonb
  created_by
  created_at
```

Store run envelopes similarly:

```text
runs
  id
  level_version_id
  guest_session_id / user_id
  raw_inputs_jsonb
  clock_anchors_jsonb
  judgements_jsonb
  score
  integrity_status
```

This is the MVP sweet spot. A level has tens or thousands of targets, but the runtime loads the complete level. There is no product need to join individual notes across levels yet.

Add normalized read-model tables only when needed for a measured query such as:

- searching levels by BPM or duration;
- aggregate note density;
- analytics across lanes;
- partial streaming of extremely large levels.

Those tables are derived indexes. `geometry_jsonb + geometry_sha256` remains canonical.

### Option: fully normalized note geometry

```text
level_versions
lanes
tempo_segments
meter_segments
bars
beats
targets
target_source_notes
```

Advantages:

- SQL can query any musical coordinate;
- individual-note updates are straightforward;
- conventional foreign-key integrity.

Disadvantages:

- significantly more migrations and joins;
- runtime still needs the whole level reconstructed into one payload;
- easier to create ordering/canonicalization differences;
- editing one note is not even in MVP.

Verdict: premature. Consider it when Studio becomes a real collaborative DAW.

### Option: artifact-only geometry in object storage

Database stores only a version row, hash, and object key. The complete canonical JSON lives in object storage.

Advantages:

- extremely clear immutability;
- cheap CDN distribution;
- database remains small.

Disadvantages:

- two-system transaction when creating a version;
- Cloud Lab inspection and validation need another fetch;
- harder backups and local development;
- negligible benefit for small Alpha levels.

Verdict: useful as an exported mirror, not the only MVP source of truth.

## 3. Database provider options

### A. Neon Postgres — recommended

Good fit when the apps and API deploy on Vercel:

- native Vercel Marketplace integration;
- managed Postgres rather than a proprietary document model;
- scale-to-zero development posture;
- branching can support preview environments;
- standard SQL makes migration possible later.

Risk: serverless connection behavior must use the provider's supported driver or pooling, and the database region must be near the API.

### B. Railway, Render, Fly, AWS RDS, or equivalent managed Postgres

Same logical schema with a more traditional persistent server/database topology.

Advantages:

- conventional connections;
- easier pairing with an ffmpeg/media worker;
- fewer serverless-runtime constraints.

Disadvantages:

- more infrastructure and minimum monthly spend;
- preview environments and scale-to-zero may require more setup.

Good fallback if media processing grows beyond Vercel's comfortable function model.

### C. Turso/libSQL or hosted SQLite

Attractive because it sounds lighter.

Advantages:

- simple local-first development;
- low operational surface;
- excellent for read-heavy edge replicas.

Disadvantages for this MVP:

- the product is transaction-heavy around invite use, run claim, version creation, and audit;
- auth library/plugin support and migration paths need more care;
- multiple independent server deployments make a local SQLite file impossible;
- Postgres JSONB and constraints match the model better.

Verdict: use SQLite for isolated tests or local compiler fixtures, not the shared production control plane.

### D. Supabase

Fastest all-in-one path for Postgres, auth, storage, and realtime.

Why it is not the current recommendation:

- the founder prefers a smaller, more product-owned auth surface;
- Loreth already demonstrates how deeply Supabase can spread through application code;
- FizzRanked does not need realtime subscriptions for MVP;
- Better Auth plus plain Postgres keeps identity and domain authorization in the monorepo.

Supabase remains a valid fallback, not a technical impossibility.

### E. Firebase, Firestore, or Convex-style document backend

Strong rapid-product and realtime experience, but weaker fit for this data model:

- immutable level versions are documents, but permissions, one-time claims, audit, accounts, and runs are relational;
- deterministic SQL reports in Cloud Lab are valuable;
- migration away from provider-specific authorization/query semantics becomes harder.

Verdict: no compelling MVP advantage.

## 4. Media storage options

Video and MIDI bytes do not belong in Postgres.

### A. Cloudflare R2 — recommended private-media option

- S3-compatible API;
- server-generated presigned PUT for direct uploads;
- server-generated presigned GET for temporary playback access;
- direct delivery currently has no egress charge;
- easy to place behind a small storage adapter.

Validate before commitment:

- browser range requests through the exact signed URL flow;
- CORS for Studio uploads and video playback;
- URL expiry during long play sessions;
- cache behavior for private immutable objects.

### B. Vercel Blob — fastest integrated option

- easiest Vercel setup;
- client uploads avoid the Function payload limit;
- good immutable-object workflow;
- convenient for a one-provider prototype.

Tradeoff: private delivery is more coupled to Vercel's delivery/function path, and private video economics differ from public blobs. Test range seeking and authorization before selecting it.

### C. AWS S3

- most established signed-URL and lifecycle model;
- standard private range delivery;
- broad media tooling compatibility.

Tradeoff: more IAM, bucket, CDN, billing, and environment setup than the MVP needs.

### D. Mux or Cloudflare Stream

Useful if uploads require broad transcoding, adaptive bitrate streaming, thumbnails, and playback analytics.

Tradeoff: adds vendor video objects and cost before the first 16 MB H.264/AAC fixture proves that it needs them.

Verdict: later if browser/media evidence demands a video platform.

## 5. Authentication options

### A. Better Auth — recommended

- identity/session implementation stays in the TypeScript codebase;
- uses the same Postgres;
- supports email/password and email-based flows;
- database migrations and adapters are documented;
- organization/role facilities exist if creator teams become real;
- custom Lab, Studio, and player login pages remain fully owned.

FizzRanked still owns domain authorization. A session identifies a user; server permission checks decide whether that user may edit, review, launch, or administer a level.

### B. Auth.js

Lighter and widely integrated, especially for social sign-in and magic links.

Tradeoff: more account-management, role, verification, and domain authorization work remains ours. It is viable if Better Auth's surface feels too large after the spike.

### C. Clerk

Fastest polished hosted-auth option with strong prebuilt account/organization UI.

Tradeoff: external user system, pricing/plan coupling, and custom roles can involve paid B2B features. It is less “owned and light” even if implementation is quick.

### D. Custom auth

Do not implement passwords, reset tokens, verification, session rotation, or OAuth from scratch. Custom login **pages** are required; custom security primitives are not.

## 6. Application-framework options

### A. Separate Next.js apps in one monorepo — recommended

```text
apps/studio
apps/cloud-lab
apps/web
apps/runtime-host
apps/api
```

Advantages:

- straightforward Vercel deployments and custom domains;
- shared React UI and TypeScript packages;
- server-rendered challenge/account surfaces where useful;
- client-heavy Studio/runtime routes still work;
- preview deployments per app.

Tradeoff: five app builds and careful shared-package boundaries.

### B. One Next.js application with route groups/subdomains

Advantages:

- fastest initial bootstrap;
- one deployment and session configuration.

Tradeoff:

- weaker isolation between admin, authoring, runtime, and consumer code;
- harder independent deployment and security headers;
- directly conflicts with the intended separately owned surfaces.

Verdict: acceptable for a throwaway spike, not the desired platform shape.

### C. Vite SPAs plus standalone Node API

Advantages:

- very lean Studio and runtime builds;
- clean frontend/backend separation;
- no server-component complexity.

Tradeoff:

- consumer account/challenge pages lose convenient server rendering;
- more manual routing, metadata, and deployment wiring.

Viable, but a mixed stack is unnecessary unless Next.js impedes the canvas/runtime work.

## 7. API options

### Dedicated TypeScript API — recommended boundary

Keep `apps/api` separately deployable even if it initially runs as Vercel Functions. It owns:

- auth handlers and sessions;
- server permissions;
- uploads and asset completion;
- projects and compiles;
- level lifecycle and invitations;
- runtime bootstrap;
- run recomputation and claim;
- Cloud Lab metrics/audit queries.

Use standards-based Request/Response handlers. A small router such as Hono is optional; the domain packages must not depend on the router.

### API routes inside Cloud Lab

Fast initially, but makes the administrative UI deployment the backend of the consumer site and runtime. It blurs security and release ownership.

Verdict: avoid except as a very short bootstrap.

## 8. Jobs, queues, and caches

MVP requires none for MIDI compilation or scoring. Both are bounded synchronous operations.

Potential asynchronous work:

- video metadata inspection;
- MOV-to-MP4 remux;
- email delivery;
- metric aggregation.

Start with a database job row plus one bounded worker/function if remux is required. Do not add Redis, Kafka, a general queue, or a workflow platform until retries and duration prove the need.

Cache canonical level bootstraps by immutable version hash at the CDN/application layer. Do not introduce Redis merely to cache objects that never change.

## 9. Metrics options

### Postgres events first — recommended

Append small events to `product_events` and build Cloud Lab SQL summaries for:

- invite opens;
- play starts/completions;
- retries;
- score-save clicks;
- sign-ups and run claims;
- technical failures.

This keeps the first funnel inspectable without a new vendor.

### PostHog or equivalent later

Add when event volume, funnels, session replay, or experimentation outgrow Cloud Lab queries. Do not send raw input logs, media URLs, or invite tokens to a generic analytics vendor.

## 10. Three complete stack profiles

### Profile 1 — fastest Vercel prototype

```text
Next.js apps + Vercel Functions
Neon Postgres + Drizzle
Better Auth
Vercel Blob
Postgres product events
```

Choose when integration speed matters most and private Blob video passes the seek/delivery test.

### Profile 2 — balanced private-media MVP — recommended

```text
Next.js apps on Vercel
dedicated TypeScript API on Vercel
Neon Postgres + Drizzle
Better Auth
Cloudflare R2 presigned private media
Postgres product events
```

Choose when private video delivery, clean provider boundaries, and low media egress matter without running servers.

### Profile 3 — traditional service

```text
React/Next frontends on Vercel
long-running Node API/worker on Fly, Render, Railway, or similar
managed Postgres
R2 or S3
Better Auth
```

Choose only if ffmpeg processing, persistent connections, or background work becomes central. It is more infrastructure than the current fixture needs.

## 11. Accepted decision

Profile 2 is accepted by [ADR-001](ADR-001-PLATFORM-STACK.md). P1 validates its configuration:

1. Neon/Drizzle transaction and migration smoke test.
2. Better Auth shared-session behavior across FizzRanked subdomains.
3. R2 presigned upload, authorized range playback, expiry, and CORS test.
4. Vercel deployment of all apps from one workspace.
5. Canonical JSONB level round trip and byte-identical hash validation.
6. Browser/server scorer import and equality test.

These are contingency directions, not pre-authorized automatic substitutions. A provider change requires a superseding ADR:

- R2 failure -> Vercel Blob prototype, then S3;
- Better Auth failure -> Auth.js or Clerk, not custom auth;
- Neon failure -> another managed Postgres, not a document database rewrite;
- Vercel function/media failure -> dedicated Node worker, not a platform rewrite.

## 12. Current source notes

Reviewed 2 November 2026:

- [Postgres on Vercel](https://vercel.com/docs/postgres)
- [Neon for Vercel](https://vercel.com/marketplace/neon)
- [Better Auth database adapters](https://better-auth.com/docs/concepts/database)
- [Better Auth installation](https://better-auth.com/docs/installation)
- [Auth.js overview](https://authjs.dev/getting-started)
- [Clerk roles and permissions](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions)
- [Vercel Blob client uploads](https://vercel.com/docs/vercel-blob/client-upload)
- [Vercel Function limits](https://vercel.com/docs/functions/limitations)
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
