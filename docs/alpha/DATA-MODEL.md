# FizzRanked V1 Alpha data model

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Stack authority:** [ADR-001](ADR-001-PLATFORM-STACK.md)  
**Product authority:** [Platform MVP PRD](PRD-PLATFORM-MVP.md)  
**Purpose:** theoretical Postgres contract to drive Drizzle schema and migrations; no migration is implemented by this document

## 1. Scope decision

This model supports one product loop:

```text
trusted operator creates Level
  -> Studio binds video + MIDI and compiles immutable LevelVersion
  -> operator approves and launches private Challenge
  -> guest or player opens a grant and plays
  -> server verifies Run
  -> guest may create an account and claim Run
```

FR Studio and Cloud Lab are private backend tools for **one to three people**. Alpha is not a multi-tenant creator platform. Every active operator may inspect and author every level; only an `ADMIN` may grant or revoke operator access.

Consequently, this model deliberately has no organization, team, workspace, seat, subscription, creator entitlement, or per-level collaborator table.

## 2. Database conventions

| Concern | Alpha rule |
|---|---|
| Database | One Neon Postgres production database |
| Query/migrations | Drizzle schema plus checked-in SQL migrations |
| Primary keys | UUID for auth and product entities; `bigint identity` only for high-volume append-only events |
| User references | UUID foreign key to `auth_users.id` |
| Time | `timestamptz`, UTC at rest |
| Media time | integer milliseconds; MIDI source ticks use `bigint` inside canonical JSON |
| Hash | lowercase 64-character SHA-256 hex; secrets use a keyed digest where noted |
| State values | `text` plus `CHECK`, not Postgres enum types, so states can evolve through ordinary migrations |
| Structured payloads | `jsonb`, validated at the API boundary with versioned schemas |
| Names | snake_case physical tables and columns |
| Deletes | restrict canonical/audit deletion; use explicit lifecycle states instead of generic soft-delete columns |
| Client access | browsers never connect directly to Postgres |

Every mutable row has `created_at` and `updated_at`. Immutable or append-only rows have `created_at` and intentionally no `updated_at` unless a narrowly defined lifecycle requires it.

`geometry_jsonb`, raw run inputs, review checklists, and event properties are appropriate JSONB. Identity, ownership, lifecycle, access, score summaries, and hashes remain first-class typed columns.

## 3. Table inventory

### Better Auth-owned

1. `auth_users`
2. `auth_sessions`
3. `auth_accounts`
4. `auth_verifications`

### FizzRanked-owned

5. `profiles`
6. `operator_access`
7. `assets`
8. `levels`
9. `studio_projects`
10. `compile_runs`
11. `level_versions`
12. `level_version_reviews`
13. `rights_attestations`
14. `challenges`
15. `challenge_access_grants`
16. `guest_sessions`
17. `runs`
18. `run_claims`
19. `product_events`
20. `audit_events`
21. `idempotency_keys`

This is the complete Alpha target. A table is not required merely because a future SaaS product might need it.

## 4. Relationship map

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : has
  AUTH_USERS ||--o| OPERATOR_ACCESS : may_receive
  AUTH_USERS ||--o{ ASSETS : uploads
  AUTH_USERS ||--o{ LEVELS : creates

  LEVELS ||--|| STUDIO_PROJECTS : authors_through
  STUDIO_PROJECTS ||--o{ COMPILE_RUNS : compiles
  LEVELS ||--o{ LEVEL_VERSIONS : freezes
  COMPILE_RUNS ||--o| LEVEL_VERSIONS : produces
  LEVEL_VERSIONS ||--o{ LEVEL_VERSION_REVIEWS : receives
  LEVELS ||--o{ RIGHTS_ATTESTATIONS : carries

  ASSETS ||--o{ STUDIO_PROJECTS : supplies
  ASSETS ||--o{ LEVEL_VERSIONS : binds

  LEVEL_VERSIONS ||--o{ CHALLENGES : launches_as
  CHALLENGES ||--o{ CHALLENGE_ACCESS_GRANTS : authorizes
  CHALLENGES ||--o{ GUEST_SESSIONS : opens
  CHALLENGES ||--o{ RUNS : contains
  LEVEL_VERSIONS ||--o{ RUNS : fixes_geometry
  GUEST_SESSIONS ||--o{ RUNS : attempts
  AUTH_USERS ||--o{ RUNS : owns
  RUNS ||--o| RUN_CLAIMS : may_offer
```

Event, audit, and idempotency rows reference these entities without owning them.

## 5. Better Auth-owned tables

FizzRanked pins Better Auth, configures UUID ids and the physical model names below, then generates the Drizzle schema with the Better Auth CLI. The generated schema for that pinned version is authoritative; plugin adoption may add fields or tables through a reviewed migration.

FizzRanked product code must not write credential, provider-token, verification-value, or session-token fields directly.

### 5.1 `auth_users`

Core authenticated identity.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `name` | `text` | required by Better Auth |
| `email` | `text` | unique, normalized by auth configuration |
| `email_verified` | `boolean` | default false |
| `image` | `text null` | provider/user image URL, not an R2 authorization mechanism |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

Game/profile fields do not accumulate here. They live in `profiles` so Better Auth upgrades remain isolated.

### 5.2 `auth_sessions`

Server authentication sessions.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `user_id` | `uuid` | FK `auth_users`, cascade when auth account is deleted under an approved privacy flow |
| `token` | `text` | unique; Better Auth-owned secret |
| `expires_at` | `timestamptz` | required, indexed |
| `ip_address` | `text null` | sensitive operational field |
| `user_agent` | `text null` | sensitive operational field |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

Cloud Lab never displays the raw token.

### 5.3 `auth_accounts`

One authentication method/provider identity linked to a user.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `user_id` | `uuid` | FK `auth_users` |
| `account_id` | `text` | provider-side stable identifier |
| `provider_id` | `text` | `credential` or configured provider |
| `access_token` | `text null` | Better Auth-owned sensitive value |
| `refresh_token` | `text null` | Better Auth-owned sensitive value |
| `access_token_expires_at` | `timestamptz null` | provider metadata |
| `refresh_token_expires_at` | `timestamptz null` | provider metadata |
| `scope` | `text null` | provider metadata |
| `id_token` | `text null` | Better Auth-owned sensitive value |
| `password` | `text null` | library-managed credential hash, never plaintext and never product-readable |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

Required uniqueness follows the generated Better Auth schema, including provider/account identity.

### 5.4 `auth_verifications`

Short-lived email verification, reset, OTP, or magic-link material used by the selected auth method.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `identifier` | `text` | indexed lookup identity |
| `value` | `text` | Better Auth-owned sensitive value |
| `expires_at` | `timestamptz` | indexed; expired records may be cleaned up |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

## 6. Identity and operator authorization

### 6.1 `profiles`

FizzRanked-facing player identity, created lazily when an account needs a saved score/profile.

| Column | Type | Rule |
|---|---|---|
| `user_id` | `uuid` | PK/FK `auth_users` |
| `handle` | `text null` | case-insensitive unique when present |
| `display_name` | `text` | player-facing name |
| `avatar_asset_id` | `uuid null` | FK `assets`; image kind only |
| `status` | `text` | `ACTIVE` or `DISABLED` |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

Disabling a profile prevents product activity but does not substitute for revoking auth sessions when account security requires it.

### 6.2 `operator_access`

The complete Studio/Cloud Lab permission model for Alpha.

| Column | Type | Rule |
|---|---|---|
| `user_id` | `uuid` | PK/FK `auth_users` |
| `role` | `text` | `OPERATOR` or `ADMIN` |
| `granted_by_user_id` | `uuid` | FK `auth_users`; bootstrap admin is seeded by migration |
| `granted_at` | `timestamptz` | required |
| `revoked_at` | `timestamptz null` | non-null means no operator access |
| `note` | `text null` | non-sensitive administrative context |

Rules:

- all active operators can create, edit, compile, review, launch, pause, and inspect Alpha levels;
- only `ADMIN` can grant/revoke operator access or disable another account;
- permissions are checked in the API on every privileged request;
- ordinary players have no role row;
- there is no `CREATOR`, `REVIEWER`, organization, or per-level membership table in Alpha.

## 7. Media and authoring control plane

### 7.1 `assets`

Metadata and readiness for one immutable private R2 object.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key; allocated before presigning upload |
| `created_by_user_id` | `uuid` | FK `auth_users`; active operator |
| `kind` | `text` | `SOURCE_VIDEO`, `PLAYBACK_VIDEO`, `SOURCE_MIDI`, `ANNOTATION_EXPORT`, or `AVATAR` |
| `status` | `text` | `UPLOADING`, `VERIFYING`, `READY`, `FAILED`, `QUARANTINED`, or `RETIRED` |
| `storage_provider` | `text` | fixed `R2` in Alpha |
| `bucket` | `text` | server-side bucket identifier |
| `object_key` | `text` | globally unique; opaque, never a signed URL |
| `original_filename` | `text null` | display only; never used as object authority |
| `content_type` | `text` | verified MIME type |
| `byte_size` | `bigint null` | set after object verification |
| `sha256` | `char(64) null` | required before `READY` |
| `duration_ms` | `integer null` | required for ready video/audio-bearing media |
| `technical_metadata_jsonb` | `jsonb` | codec, container, dimensions, stream details, MIDI format/PPQ summary |
| `derived_from_asset_id` | `uuid null` | self-FK for playback derivative/export provenance |
| `created_at` | `timestamptz` | required |
| `ready_at` | `timestamptz null` | readiness transition |
| `retired_at` | `timestamptz null` | administrative retirement, not immediate deletion |

Constraints and indexes:

- unique `(bucket, object_key)`;
- ready assets require `sha256`, `byte_size`, and verified metadata;
- playback derivatives require `derived_from_asset_id`;
- index `sha256`, `status`, `created_by_user_id`, and `created_at`;
- no raw upload token, R2 credential, presigned URL, or public URL is stored;
- `LevelVersion` references prevent retirement/deletion of in-use assets.

An `asset_uploads` table is unnecessary for Alpha. The `UPLOADING -> VERIFYING -> READY/FAILED` state on `assets`, plus audit events, fully represents the single-object direct upload.

### 7.2 `levels`

Stable Cloud Lab identity and lifecycle container.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `slug` | `text` | unique, stable public-safe identifier |
| `title` | `text` | required |
| `description` | `text null` | optional challenge context |
| `creator_user_id` | `uuid` | FK `auth_users`; credit/provenance, not an ACL |
| `lifecycle_status` | `text` | `DRAFT`, `AUTHORING`, `REVIEW_READY`, `PRIVATE_LIVE`, `PAUSED`, or `RETIRED` |
| `visibility` | `text` | database permits `PRIVATE` only in Alpha |
| `active_version_id` | `uuid null` | FK `level_versions`; must belong to the same level and be approved |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

`PUBLIC` remains a future application concept, not an accepted Alpha row value. A later migration introduces it with the public rights/access model.

### 7.3 `studio_projects`

Mutable Studio draft for one level.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `level_id` | `uuid` | unique FK `levels`; one project per Alpha level |
| `source_video_asset_id` | `uuid null` | FK ready `SOURCE_VIDEO` asset |
| `playback_video_asset_id` | `uuid null` | FK ready `PLAYBACK_VIDEO` or same playable source |
| `source_midi_asset_id` | `uuid null` | FK ready `SOURCE_MIDI` asset |
| `midi_offset_ms` | `integer` | default `0`; no stretch/warp |
| `lane_mapping_jsonb` | `jsonb` | versioned one-to-five-lane mapping |
| `editor_settings_jsonb` | `jsonb` | non-canonical Studio view settings |
| `draft_revision` | `integer` | monotonic optimistic-lock version |
| `status` | `text` | `EMPTY`, `DRAFT`, `READY_TO_COMPILE`, or `COMPILE_ERROR` |
| `created_by_user_id` | `uuid` | FK active operator |
| `updated_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

Every save supplies the last-read `draft_revision`; the update increments it or fails with a conflict. A project is never playable or scoreable.

### 7.4 `compile_runs`

Reproducibility record for one authoritative compile attempt.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `studio_project_id` | `uuid` | FK `studio_projects` |
| `draft_revision` | `integer` | exact project revision compiled |
| `input_fingerprint_sha256` | `char(64)` | hash of asset hashes, offset, mapping, policies, and compiler inputs |
| `compiler_version` | `text` | immutable build/version identifier |
| `annotation_schema_version` | `text` | intended output schema |
| `status` | `text` | `QUEUED`, `RUNNING`, `SUCCEEDED`, or `FAILED` |
| `input_snapshot_jsonb` | `jsonb` | canonical compile inputs excluding media bytes |
| `validation_jsonb` | `jsonb null` | structured warnings/errors and fixture facts |
| `error_code` | `text null` | stable machine code |
| `error_detail` | `text null` | bounded, scrubbed detail |
| `requested_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required |
| `started_at` | `timestamptz null` | execution time |
| `completed_at` | `timestamptz null` | terminal time |

The output is found through `level_versions.compile_run_id`. Recompiling identical inputs may reuse a prior successful artifact only after validating its hash; it still returns explicit provenance.

### 7.5 `level_versions`

Immutable execution artifact used by the runtime and scorer.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `level_id` | `uuid` | FK `levels` |
| `version_number` | `integer` | monotonic within level |
| `compile_run_id` | `uuid` | unique FK successful `compile_runs` |
| `source_video_asset_id` | `uuid` | FK ready asset |
| `playback_video_asset_id` | `uuid` | FK ready playable asset |
| `source_midi_asset_id` | `uuid` | FK ready MIDI asset |
| `level_duration_ms` | `integer` | full playback video duration |
| `midi_offset_ms` | `integer` | frozen synchronization value |
| `annotation_schema_version` | `text` | parser contract |
| `compiler_version` | `text` | producing compiler |
| `runtime_compatibility_version` | `text` | minimum/contract runtime family |
| `scorer_version` | `text` | authoritative scorer implementation |
| `ruleset_version` | `text` | judgement/score configuration |
| `geometry_jsonb` | `jsonb` | complete validated Fizz annotation |
| `geometry_sha256` | `char(64)` | canonical serialized annotation hash |
| `validation_jsonb` | `jsonb` | successful compile validation report |
| `created_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required; no `updated_at` |

Constraints and indexes:

- unique `(level_id, version_number)`;
- unique `compile_run_id`;
- unique `(level_id, geometry_sha256)` may deduplicate identical outputs;
- all three assets and the compile project belong to the same level workflow;
- JSON schema validation and hash recomputation happen before insert;
- no update repository method exists;
- a database trigger should reject `UPDATE` and `DELETE` outside a dedicated break-glass migration role;
- index `(level_id, created_at desc)` and `geometry_sha256`.

Individual bars, beats, lanes, notes, targets, and MIDI events are **not database tables**. They remain inside the immutable, schema-versioned annotation because every runtime load consumes the complete object.

### 7.6 `level_version_reviews`

Append-only human launchability decision.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `level_version_id` | `uuid` | FK `level_versions` |
| `decision` | `text` | `APPROVED`, `CHANGES_REQUESTED`, or `REVOKED` |
| `checklist_jsonb` | `jsonb` | versioned launchability checks and observed values |
| `note` | `text null` | reviewer context |
| `reviewed_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required; no update/delete |

The latest valid decision controls launchability. This row does not mutate the version artifact.

### 7.7 `rights_attestations`

Operator assertion that the private fixture may be uploaded and played in the intended Alpha context.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `level_id` | `uuid` | FK `levels` |
| `source_video_asset_id` | `uuid` | FK `assets` |
| `statement_version` | `text` | exact attestation language version |
| `basis` | `text` | `OWNED`, `LICENSED`, `PERMISSION`, or `INTERNAL_TEST` |
| `note` | `text null` | non-sensitive evidence reference |
| `status` | `text` | `VALID` or `WITHDRAWN` |
| `attested_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required |
| `withdrawn_at` | `timestamptz null` | required when withdrawn |

Private launch requires a current valid attestation for the bound source video. This is an audit control, not a legal conclusion.

## 8. Private challenge access

### 8.1 `challenges`

Launch of exactly one immutable level version.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `slug` | `text` | unique opaque URL identifier |
| `level_id` | `uuid` | FK `levels` |
| `level_version_id` | `uuid` | FK `level_versions`; must belong to `level_id` |
| `status` | `text` | `DRAFT`, `LIVE`, `PAUSED`, or `RETIRED` |
| `visibility` | `text` | fixed `PRIVATE` in Alpha |
| `starts_at` | `timestamptz null` | optional availability window |
| `ends_at` | `timestamptz null` | optional availability window |
| `created_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required |
| `launched_at` | `timestamptz null` | first live transition |
| `updated_at` | `timestamptz` | administrative state only |

A challenge never follows `levels.active_version_id` dynamically. It remains pinned to the exact reviewed version it launched.

The [Topology challenge](ROADMAP.md#phase-1--topology) also pins a playback window of `0–10000 ms` on launch. Bootstrap serves that window and run verification uses the same bounds. The window describes the playable attempt within the full versioned chart. It is independent of the challenge availability timestamps `starts_at` and `ends_at`.

### 8.2 `challenge_access_grants`

Revocable permission to open one private challenge.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `challenge_id` | `uuid` | FK `challenges` |
| `grant_kind` | `text` | `TOKEN` or `USER` |
| `user_id` | `uuid null` | FK `auth_users`; required for `USER` |
| `token_digest` | `char(64) null` | unique keyed digest; required for `TOKEN` |
| `label` | `text null` | operator-facing description |
| `max_uses` | `integer null` | null means no explicit count limit before expiry/revocation |
| `use_count` | `integer` | default zero, transactionally incremented |
| `expires_at` | `timestamptz null` | optional hard expiry |
| `revoked_at` | `timestamptz null` | immediate future-bootstrap revocation |
| `last_used_at` | `timestamptz null` | operational visibility |
| `created_by_user_id` | `uuid` | FK active operator |
| `created_at` | `timestamptz` | required |

Checks enforce exactly one subject: `TOKEN` has `token_digest` and no `user_id`; `USER` has `user_id` and no token. Store only an HMAC-SHA-256 digest of a high-entropy link secret, never the raw link. The raw secret is shown once at creation.

### 8.3 `guest_sessions`

Temporary player identity after a valid token grant opens a challenge.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `challenge_id` | `uuid` | FK `challenges` |
| `access_grant_id` | `uuid` | FK active `challenge_access_grants` |
| `secret_digest` | `char(64)` | unique keyed digest of secure cookie secret |
| `created_at` | `timestamptz` | required |
| `last_seen_at` | `timestamptz` | bounded update frequency |
| `expires_at` | `timestamptz` | indexed |
| `revoked_at` | `timestamptz null` | operator/security revocation |

This is a product guest identity, not a Better Auth session. It can create runs only for its bound challenge and cannot access Studio, Lab, account data, or other challenges.

## 9. Runs and score ownership

### 9.1 `runs`

One play attempt bound forever to the challenge, level version, scorer, and raw input evidence used to verify it.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `challenge_id` | `uuid` | FK `challenges` |
| `level_version_id` | `uuid` | FK `level_versions`; copied from challenge at start |
| `guest_session_id` | `uuid null` | FK `guest_sessions` |
| `user_id` | `uuid null` | FK `auth_users`; set initially for signed-in play or later by claim |
| `submit_token_digest` | `char(64)` | one-run submission authorization; never returned after issue |
| `status` | `text` | `STARTED`, `SUBMITTED`, `VERIFIED`, `INVALID`, or `ABANDONED` |
| `runtime_version` | `text` | client runtime build |
| `scorer_version` | `text` | exact server scorer |
| `ruleset_version` | `text` | exact ruleset |
| `annotation_sha256` | `char(64)` | must equal the pinned version hash |
| `calibration_jsonb` | `jsonb` | declared delay/calibration state |
| `clock_anchors_jsonb` | `jsonb` | media/performance clock evidence |
| `raw_inputs_jsonb` | `jsonb` | ordered input log, bounded by schema/size |
| `judgements_jsonb` | `jsonb null` | server-recomputed per-target result |
| `score` | `integer null` | server-computed only |
| `max_score` | `integer null` | server-computed only |
| `accuracy` | `numeric(7,6) null` | range `0..1` |
| `integrity_status` | `text` | `PENDING`, `VALID`, or `REJECTED` |
| `integrity_reason` | `text null` | stable code, not a client-controlled message |
| `started_at` | `timestamptz` | required |
| `submitted_at` | `timestamptz null` | first accepted submission |
| `verified_at` | `timestamptz null` | terminal recomputation time |
| `claimed_at` | `timestamptz null` | guest-to-user ownership transition |

State rules:

- at creation, exactly one of `guest_session_id` or `user_id` identifies the actor;
- after a guest claim, both may be present: the guest id remains provenance and `user_id` becomes owner;
- `level_version_id`, versions, annotation hash, raw inputs, and verified result cannot change after `VERIFIED`/`INVALID`;
- submission is idempotent; a second different payload is rejected;
- browser-computed score is diagnostic only and is never written as authoritative;
- index `(challenge_id, started_at desc)`, `(user_id, started_at desc)`, `(guest_session_id, started_at desc)`, `status`, and `integrity_status`.

### 9.2 `run_claims`

Single-use bridge from a verified guest run to a Better Auth account.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `run_id` | `uuid` | unique FK `runs` |
| `claim_token_digest` | `char(64)` | unique keyed digest of high-entropy secret |
| `status` | `text` | `AVAILABLE`, `CLAIMED`, `EXPIRED`, or `REVOKED` |
| `expires_at` | `timestamptz` | indexed |
| `claimed_by_user_id` | `uuid null` | FK `auth_users` |
| `created_at` | `timestamptz` | required |
| `claimed_at` | `timestamptz null` | set once |

Claim transaction locks both claim and run, verifies an eligible verified guest run, changes claim status once, sets `runs.user_id` and `runs.claimed_at`, and appends audit/product events. It never creates a second score row.

## 10. Metrics, audit, and request safety

### 10.1 `product_events`

Small first-party funnel stream for Alpha decisions.

| Column | Type | Rule |
|---|---|---|
| `id` | `bigint identity` | primary key |
| `event_id` | `uuid` | unique client/server dedupe id |
| `event_name` | `text` | controlled vocabulary |
| `occurred_at` | `timestamptz` | event clock |
| `received_at` | `timestamptz` | server clock |
| `user_id` | `uuid null` | FK `auth_users` |
| `guest_session_id` | `uuid null` | FK `guest_sessions` |
| `level_id` | `uuid null` | FK `levels` |
| `challenge_id` | `uuid null` | FK `challenges` |
| `run_id` | `uuid null` | FK `runs` |
| `request_id` | `uuid null` | trace correlation |
| `properties_jsonb` | `jsonb` | allowlisted non-secret dimensions |

Initial events include challenge opened, play started, play completed, result shown, claim started, account created, and run claimed. No emails, raw tokens, signed URLs, raw input tape, or full IP addresses enter analytics properties.

### 10.2 `audit_events`

Append-only privileged and security-relevant history.

| Column | Type | Rule |
|---|---|---|
| `id` | `bigint identity` | primary key |
| `actor_user_id` | `uuid null` | FK `auth_users`; null only for named system actor |
| `actor_kind` | `text` | `USER` or `SYSTEM` |
| `action` | `text` | controlled verb such as `LEVEL_VERSION_APPROVED` |
| `target_type` | `text` | controlled entity type |
| `target_id` | `uuid null` | target id where applicable |
| `before_jsonb` | `jsonb null` | bounded state summary, not entire sensitive row |
| `after_jsonb` | `jsonb null` | bounded state summary |
| `request_id` | `uuid null` | API trace id |
| `ip_digest` | `char(64) null` | keyed digest when security investigation requires correlation |
| `created_at` | `timestamptz` | required; no update/delete |

Audit covers operator grant/revoke, asset quarantine/retirement, compile/version creation, review, launch/pause/retire, grant create/revoke, profile disable, run rejection, and run claim. It never stores auth tokens, invite secrets, claim secrets, passwords, provider tokens, signed URLs, or complete raw run input.

### 10.3 `idempotency_keys`

Short-lived replay protection for mutation endpoints where duplicate requests would create divergent product state.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key |
| `scope` | `text` | endpoint/operation family |
| `key` | `text` | client-provided opaque key |
| `actor_fingerprint` | `text` | authenticated user or guest scope |
| `request_sha256` | `char(64)` | canonical request hash |
| `status` | `text` | `IN_PROGRESS`, `SUCCEEDED`, or `FAILED` |
| `response_status` | `integer null` | replayable HTTP status |
| `response_jsonb` | `jsonb null` | safe response summary/resource ids only |
| `created_at` | `timestamptz` | required |
| `completed_at` | `timestamptz null` | terminal time |
| `expires_at` | `timestamptz` | cleanup boundary |

Unique `(scope, key, actor_fingerprint)`. Never cache a raw private token or signed R2 URL in `response_jsonb`; token-issuing endpoints return a replay-safe resource id and rotate/reissue through explicit logic.

## 11. Cross-table invariants

These rules require transactions and, where practical, deferred constraints or database triggers:

1. `levels.active_version_id` belongs to that level and its latest review decision is `APPROVED`.
2. `challenges.level_version_id` belongs to `challenges.level_id`.
3. A challenge can enter `LIVE` only when its version validates, has an active approval, all assets are ready, and the source video has a valid rights attestation.
4. Every run copies the exact version, annotation hash, scorer, and ruleset from its challenge bootstrap.
5. A token grant cannot increment beyond `max_uses`; expiry and revocation are checked in the same locked transaction.
6. A guest session and any run it creates belong to the same challenge.
7. A run is claimed at most once and only by one user.
8. Immutable level geometry and terminal run evidence cannot be mutated by normal application credentials.
9. Signed media access is issued only after current challenge/grant/session authorization; possession of an old database id is insufficient.
10. R2 asset deletion is blocked while any project or version references the asset.

## 12. Transaction boundaries

| Operation | Single transaction guarantees |
|---|---|
| Create level | `levels` + `studio_projects` + audit |
| Finish upload | lock asset, verify object metadata/hash, mark ready, audit |
| Compile success | lock project revision, insert successful `compile_runs`, insert immutable `level_versions`, move level to review-ready, audit |
| Approve version | append review, set active version/status when valid, audit |
| Launch challenge | re-run launch checks, create/publish challenge, move level lifecycle, audit |
| Redeem token | lock grant, check status/time/count, increment usage, create guest session |
| Start run | recheck access and challenge, insert pinned run and one-time submit digest |
| Submit run | lock run, validate one payload, recompute, write terminal result, create claim if guest, events |
| Claim run | lock claim + run, consume claim once, set user ownership, events/audit |

Compilation may execute outside a database transaction, but the final validation and inserts are atomic and confirm that the project revision and asset hashes still match the compiled snapshot.

## 13. Required indexes

In addition to primary keys and explicit unique constraints:

- index every foreign-key column used for joins or restrict checks;
- `auth_sessions(token)` unique and `auth_sessions(expires_at)`;
- `profiles(lower(handle))` unique where handle is non-null;
- `assets(status, created_at)` and `assets(sha256)`;
- `levels(lifecycle_status, updated_at desc)`;
- `compile_runs(studio_project_id, created_at desc)` and `compile_runs(input_fingerprint_sha256)`;
- `level_versions(level_id, version_number desc)`;
- `level_version_reviews(level_version_id, created_at desc)`;
- `challenges(slug)` unique and `challenges(status, starts_at, ends_at)`;
- `challenge_access_grants(token_digest)` unique where present;
- `guest_sessions(secret_digest)` unique and `guest_sessions(expires_at)`;
- `runs(challenge_id, started_at desc)`, `runs(user_id, started_at desc)`, and `runs(status, started_at)`;
- `run_claims(claim_token_digest)` unique and `run_claims(status, expires_at)`;
- `product_events(event_name, occurred_at)` and `product_events(run_id)`;
- `audit_events(target_type, target_id, created_at desc)`;
- `idempotency_keys(expires_at)` for cleanup.

Do not add GIN indexes to large JSONB fields until an actual Cloud Lab query requires one. Alpha reads complete level/run documents by id and uses relational summary columns for lists.

## 14. Data access and database roles

| Credential | Capability |
|---|---|
| Migration | DDL, migrations, immutable guards; CI/deploy only |
| API runtime | required DML through repositories; no DDL and no break-glass mutation |
| Read-only operations | optional Cloud Lab reporting/support; no secrets or auth-token fields |

RLS is not the Alpha authorization boundary because clients never connect to Neon. The API authenticates and authorizes every request. Database constraints, restricted credentials, and repository tests provide defense in depth. RLS can be added if direct client/database access ever becomes a real requirement.

## 15. Retention proposal

These are safe Alpha defaults to confirm before implementation:

| Data | Proposed retention |
|---|---|
| Auth sessions/verifications | Better Auth expiry plus scheduled cleanup |
| Ready source/playback/MIDI assets | retain while referenced; no automatic Alpha deletion |
| Failed upload objects/rows | clean object after 7 days; retain bounded audit summary |
| Immutable level versions/reviews | indefinite during Alpha |
| Guest sessions | 30 days after expiry/revocation |
| Unclaimed run + claim | 30 days after claim expiry unless retained as aggregate test evidence |
| Claimed verified run | indefinite during Alpha or until approved account deletion policy applies |
| Product events | 13 months |
| Audit events | indefinite during Alpha |
| Idempotency keys | 24 hours to 7 days by operation |

Account deletion/anonymization needs a separate privacy design before public launch. It must preserve aggregate/reproducibility evidence without retaining unnecessary personal identifiers.

## 16. Tables explicitly deferred

Do not create these in Alpha:

- `organizations`, `organization_members`, `teams`, or `level_memberships`;
- `subscriptions`, `products`, `prices`, `entitlements`, or `billing_events`;
- public catalog, likes, follows, feeds, comments, moderation queues, or leaderboards;
- normalized `midi_events`, `tempo_segments`, `bars`, `beats`, `notes`, `lanes`, or `targets`;
- collaborative editor operations, branches, locks, or comments;
- media-processing job/queue tables until a real remux/transcode process needs asynchronous retry;
- Redis/session/cache tables;
- model, dataset, GPU job, separation, ASR, or transient-analysis tables;
- cosmetic inventory, passes, currencies, or storefront tables;
- a generic settings table.

If a new Alpha behavior appears to need one of these, first prove it cannot be represented by the existing canonical object and lifecycle.

## 17. Migration implementation order

1. Enable required Postgres extensions and create the Better Auth-generated core schema.
2. Create `operator_access`; seed the bootstrap admin by explicit email-to-user setup procedure, not a hard-coded password.
3. Create `assets`, then `profiles` so the optional avatar foreign key resolves.
4. Create `levels` without its active-version foreign key, then `studio_projects`.
5. Create `compile_runs`, `level_versions`, immutable guards, reviews, and rights attestations.
6. Add the deferred `levels.active_version_id` foreign key after `level_versions` exists.
7. Create challenges, access grants, and guest sessions.
8. Create runs and run claims.
9. Create product events, audit events, and idempotency keys.
10. Add cross-table triggers/constraints that cannot be expressed during initial table creation.
11. Apply representative fixture data in tests only; production migrations never include the ASU media bytes or raw invite secrets.

## 18. Schema acceptance tests

The migration suite is not complete until it proves:

- a normal player cannot become an operator through a client-writable field;
- a stale Studio `draft_revision` cannot overwrite a newer save;
- the same level cannot receive duplicate version numbers;
- normal application credentials cannot update an immutable version;
- a challenge cannot point to a version from another level;
- `PUBLIC` launch is rejected;
- a grant cannot be used after revocation, expiry, or its usage limit;
- two concurrent redemptions cannot exceed a one-use grant;
- two concurrent claims cannot assign one run twice;
- a verified run remains bound to the exact annotation hash and scorer version;
- no persisted API response includes a signed R2 URL or raw token;
- deleting an in-use asset/version is rejected;
- the ASU full-video/finite-MIDI level round-trips through JSONB with the same canonical hash.

## 19. Source boundary

Better Auth's official database documentation defines the core `user`, `session`, `account`, and `verification` models, supports generated Drizzle schema, custom physical names, and UUID configuration. The checked-in schema generated from the pinned dependency—not a copied documentation snippet—must be used when implementation begins:

- [Better Auth database model](https://better-auth.com/docs/concepts/database)
- [Better Auth installation and Drizzle adapter](https://better-auth.com/docs/installation)
- [Cloudflare R2 presigned URL model](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)

This document owns FizzRanked's product tables and invariants. [FIZZ-ANNOTATION.md](FIZZ-ANNOTATION.md) owns the structure inside `level_versions.geometry_jsonb`; [MIDI-COMPILER.md](MIDI-COMPILER.md) owns how that geometry is produced.

## Addendum: `newsletter_subscribers`

**Purpose:** capture marketing-site email signups from the home CTA; supports operator notification (`business@`) and optional welcome mail without coupling to Better Auth accounts.

| Column | Type | Rule |
|---|---|---|
| `id` | `uuid` | primary key; `gen_random_uuid()` |
| `email` | `text` | address as submitted, trimmed |
| `email_normalized` | `text` | lowercase + trim; dedupe key |
| `status` | `text` | `SUBSCRIBED` (default) or `UNSUBSCRIBED` |
| `source` | `text` | default `web-home`; CTA origin |
| `referrer` | `text null` | HTTP referrer when present |
| `user_agent` | `text null` | client UA string |
| `ip_hash` | `char(64) null` | salted SHA-256 of client IP; raw IP never stored |
| `notified_at` | `timestamptz null` | set when internal notification email succeeds |
| `welcome_sent_at` | `timestamptz null` | set when welcome email succeeds |
| `unsubscribed_at` | `timestamptz null` | set on unsubscribe |
| `created_at` | `timestamptz` | required |
| `updated_at` | `timestamptz` | required |

**Uniqueness:** unique index on `email_normalized` — at most one row per normalized address; re-signup upserts the same row.

**Lifecycle:** `SUBSCRIBED` on create; transition to `UNSUBSCRIBED` sets `unsubscribed_at`. Marketing sends honor `status`.

**Privacy:** client IP is hashed server-side (salted SHA-256 hex in `ip_hash`); plaintext IP is not persisted.
