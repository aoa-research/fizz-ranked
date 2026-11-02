# FizzRanked Platform MVP PRD

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Owns:** Studio, Cloud Lab, Level Runtime, consumer frontend, cloud data, accounts, permissions, private launch, runs, hosting shape, and MVP build order  
**Reads with:** [accepted stack](ADR-001-PLATFORM-STACK.md), [data model](DATA-MODEL.md), [stack rationale](STACK-OPTIONS.md), [MIDI compiler](MIDI-COMPILER.md), [Fizz annotation](FIZZ-ANNOTATION.md), [ASU fixture](fixtures/ASU-ALPHA-FIXTURE.md)

## 0. Executive decision

The MVP is a private, cloud-backed level-authoring and playing loop built around supplied MIDI.

```text
Cloud Lab creates Level
        |
        v
FR Studio uploads video + MIDI and maps lanes
        |
        v
authoritative compiler freezes canonical LevelVersion
        |
        v
Cloud Lab reviews, grants access, and launches private Challenge
        |
        v
FizzRanked frontend opens permissioned Level Runtime
        |
        v
guest plays -> server recomputes run -> account optionally claims score
```

No audio inference, transient detection, source separation, custom training, GPU runtime, public level catalog, paid Pro system, or final ranked competition is needed to complete this loop.

The product risk being tested is simple:

> Does a known MIDI-authored tape over a matching video produce a compelling, understandable, replayable game?

## 1. Founder intent, normalized

This section records the requested product before adding engineering interpretation.

### FR Studio

- Upload a MIDI file and its corresponding video.
- Convert MIDI into canonical Fizz level geometry: tempo/BPM, meter, bars, beats, subdivisions, lanes, and notes.
- Show the conversion so an author can confirm the tape, level settings, and notes.
- Act as the first FizzRanked level editor.
- Later grow into MIDI editing/creation and optional automated/GPU-assisted authoring.
- For MVP, remain a MIDI-plus-video converter and preview surface.

### FizzRanked Cloud Lab

- Create and manage canonical level records.
- Own backend visibility into assets, settings, data, versions, permissions, launch state, accounts, metrics, runs, and system administration.
- Open the relevant level in FR Studio for authoring.
- Review a compiled level and decide whether it is launchable.
- Generate a playable private link.
- Carry a future public state in the data model, while allowing private launch only in MVP.

### Fizz Level Runtime

- Be a stripped, deterministic data interface and player engine.
- Load a permissioned canonical level version from Cloud Lab.
- Consume exact note times, lane geometry, full-video duration, delay/calibration, and scoring rules.
- Keep client and cloud score math on the same versioned contract.
- Be reusable by Studio preview, Cloud Lab preview, and the public-facing FizzRanked frontend.
- Potentially ship through an iframe later, but not be architecturally defined by the iframe element.

### FizzRanked frontend

- Be the player-facing site.
- Open private challenges the user has been invited to.
- Later show creator-owned levels to users with Studio/Pro access.
- Wrap the Level Runtime with account, profile, avatar, sound, graphics, cosmetics, passes, and discovery experiences.
- Never alter the canonical level geometry or scoring rules through cosmetics.
- Allow a guest to play first.
- Ask the guest to create an account only after a score exists and they choose to save/claim it.

### MVP witness

1. Create a new level in Cloud Lab.
2. Open it in FR Studio.
3. Upload the ASU `.mov` plus `cole game 1 100bpm.mid`.
4. Inspect MIDI conversion, confirm that it starts at video time zero, set lanes, and preview the tape. The video continues after the last note with the same meter and an empty tape.
5. Compile an immutable canonical level version.
6. Return to Cloud Lab, confirm launchability, keep visibility private, and generate a link.
7. Open the link in the FizzRanked frontend.
8. Play as a guest with the default presentation.
9. Submit the run to the cloud for deterministic recomputation.
10. Offer account creation to claim/save the score.

That is the MVP.

## 2. Product topology

The system has four independently deployable user surfaces and one shared cloud service.

| Surface | Primary user | Owns | Must not own |
|---|---|---|---|
| FR Studio | one of 1–3 trusted operators | Asset import, full-video binding, MIDI inspection, lane mapping, preview, compile request | Player access, score authority |
| Cloud Lab | one of 1–3 trusted operators | Level lifecycle, versions, permissions, launch state, accounts, runs, metrics, audit | Note editing logic, runtime scoring implementation |
| Level Runtime | player plus all previews | Clock, drawing, input capture, local judgement, run envelope | Accounts, catalog, authoring, mutable level data |
| FizzRanked FE | guest/player; operator only for internal links | Challenge landing, navigation, account/profile presentation, runtime host, score-claim UX | Canonical geometry, authoritative score calculation |
| Cloud API | every surface | Authentication, authorization, assets, canonical records, compilation, launch bootstrap, server scoring | Product-specific visual presentation |

The surfaces may share packages and infrastructure. “Independent” means they have clean contracts, separate routes/deployments, and can evolve without importing one another's private implementation.

## 3. Naming decision: runtime, embed, and iframe

The canonical engine is named **Fizz Level Runtime**.

It is delivered in two forms:

1. `runtime-core`: framework-light clock, state machine, input log, target matcher, and scorer.
2. `runtime-host`: stripped hosted player surface that loads one launch bootstrap and renders the runtime.

The FizzRanked frontend should import the runtime UI/component directly where practical. Studio and Cloud Lab previews may either import the same component or open `runtime-host` in an isolated frame.

An iframe becomes useful for:

- strict CSS and dependency isolation;
- previewing the exact deployed runtime build;
- future third-party embeds;
- containing untrusted parent-page presentation.

An iframe is not required for the first-party FizzRanked frontend and must not become the data contract. The contract is the immutable level version plus runtime bootstrap.

## 4. Canonical objects

### 4.1 Asset

An immutable uploaded file or generated playback derivative.

```text
Asset
  id
  createdByUserId
  kind: SOURCE_VIDEO | PLAYBACK_VIDEO | SOURCE_MIDI
  sha256
  byteSize
  contentType
  storageKey
  status: UPLOADING | READY | FAILED | QUARANTINED
  technicalMetadata
  createdAt
```

Asset bytes live in private R2. The database stores identity, provenance, state, and metadata.

### 4.2 StudioProject

A mutable authoring workspace.

```text
StudioProject
  id
  levelId
  videoAssetId
  playbackAssetId
  midiAssetId
  midiOffsetMs
  laneMapping
  editorSettings
  draftRevision
  status
```

A project may change repeatedly. It is never itself playable or rankable.

### 4.3 Level

A stable Cloud Lab identity and administrative container.

```text
Level
  id
  slug
  title
  creatorUserId
  activeVersionId?
  visibility: PRIVATE | PUBLIC
  lifecycleStatus
  createdAt / updatedAt
```

`PUBLIC` exists in the type system but is rejected by the MVP launch transition.

`creatorUserId` is attribution/provenance, not a per-level permission boundary. All active Alpha operators can work on all levels.

### 4.4 LevelVersion

An immutable playable edition.

```text
LevelVersion
  id
  levelId
  versionNumber
  annotationSchemaVersion
  annotationHash
  annotationObject
  videoAssetHash
  playbackAssetHash
  midiAssetHash
  compilerVersion
  runtimeCompatibility
  rulesetVersion
  createdBy
  createdAt
  validationReport
```

A launched challenge always points to an exact `LevelVersion`. Editing creates a new version; it never changes a live one.

### 4.5 Challenge

A permissioned launch of one level version.

```text
Challenge
  id
  levelVersionId
  visibility: PRIVATE
  status: DRAFT | LIVE | PAUSED | RETIRED
  invitePolicy
  startsAt?
  endsAt?
  createdBy
```

### 4.6 ChallengeAccessGrant

The right to open a private challenge.

```text
ChallengeAccessGrant
  id
  challengeId
  tokenDigest
  grantedToUserId?
  maxUses?
  useCount
  expiresAt?
  revokedAt?
```

The playable URL carries an opaque token. The database stores only its keyed digest. The physical table is `challenge_access_grants`; “invite” remains the user-facing term. Possession of a valid unexpired token grants challenge access; it does not grant Studio or Cloud Lab permissions.

### 4.7 Run

A play attempt bound to immutable inputs.

```text
Run
  id
  challengeId
  levelVersionId
  annotationHash
  rulesetVersion
  runtimeVersion
  guestSessionId?
  userId?
  calibration
  clockAnchors
  rawInputs
  serverJudgements
  score
  integrityStatus
  createdAt
```

A guest run may later be claimed by a newly created account. Claiming changes ownership, not score or event data.

## 5. Canonical Fizz level geometry

### MIDI is the musical authority

For the MIDI-driven MVP, the uploaded MIDI file is the canonical musical base unit. FR Studio does not discover or improve its music theory. It exposes and deterministically expands what the file already declares.

```text
MIDI PPQ                         -> canonical tick resolution
MIDI tempo events               -> exact tempo segments
MIDI time-signature events      -> exact meter segments
MIDI ticks                      -> bars, beats, rational subdivisions
MIDI note-on/off events         -> canonical note geometry
video duration                  -> how long the last tempo/meter state is extended
explicit author lane mapping    -> game presentation only
```

BPM is a display calculation from MIDI's exact microseconds-per-quarter value. Meter display is a decoded representation of the complete MIDI time-signature payload. Subdivisions are exact reduced fractions of source ticks inside the beat. None is inferred from the audio or replaced by a Fizz preset.

If the MIDI changes tempo or meter, the level reproduces those changes at the same ticks. If the MIDI ends before the video, its final tempo/meter state continues to video end while the note tape is empty. If Studio eventually edits MIDI, the saved edit becomes a new canonical MIDI asset and a new level version.

The authoritative compiler reads the MIDI, author mapping, full-video binding, and constant offset. It produces a deterministic annotation object containing:

- source video and playback-video hashes;
- source MIDI hash;
- full playback-video duration as level duration;
- MIDI-to-level constant offset;
- PPQ and exact MIDI tempo map;
- time-signature/meter map;
- bars and beats;
- exact rational subdivision address for each target;
- one to five ordered lanes;
- target groups with source notes, pitch, velocity, duration, tick, level time, and source-video time;
- compiler, policy, schema, and ruleset versions;
- validation counts, warnings, and canonical hash.

### Musical address

Every target retains both clocks:

```text
symbolic:
  tick
  barIndex
  beatInBar
  subdivision = reduced rational tick offset within beat

runtime:
  levelTimeMs
  sourceVideoTimeMs = levelTimeMs
```

The compiler does not force a note onto a preferred subdivision. It reports the exact rational address implied by MIDI ticks. Future authoring tools may edit or quantize MIDI only by saving a new canonical MIDI source before a new version is compiled.

### Canonical storage

For MVP, the full annotation object may live in a Postgres JSON/JSONB column because it is small and transactionally tied to `LevelVersion`. Canonical serialized bytes and hash should also be exportable as an immutable object.

Normalized database rows may index lanes, target counts, tempo, duration, or search metadata. Those rows are read models. They do not silently become a second level truth.

## 6. Full-video level and finite MIDI tape

The first fixture establishes that MIDI duration and level duration are independent:

- ASU level/video: `105.380` seconds;
- attached MIDI note tape: `9.600` seconds, four bars at 100 BPM in 4/4;
- MIDI begins at level time zero;
- after 9.6 seconds the level remains 100 BPM and 4/4 but contains no notes;
- the level ends when the video ends, not when the MIDI end-of-track event occurs.

Runtime level time is the full playback-video time:

```text
levelTimeMs = sourceVideoTimeMs
noteTimeMs  = midiTimeMs + midiOffsetMs
midiOffsetMs = 0 for the ASU fixture
```

Tempo and meter meta-events are piecewise state. The last declared tempo and meter remain active until video end even when there are no more MIDI notes. The compiler therefore derives the continuing bar/beat grid across the full 105.38-second level and emits playable targets only where MIDI notes exist.

No video trim, looping, MIDI stretch, or media warp is required for this fixture. See the [fixture record](fixtures/ASU-ALPHA-FIXTURE.md).

## 7. FR Studio PRD

### 7.1 Entry

Studio opens only in the context of an authorized `StudioProject`:

```text
https://studio.fizzranked.com/projects/:projectId
```

Cloud Lab creates the level/project and deep-links to Studio. Studio does not create launchable cloud levels independently in MVP.

### 7.2 Required surface

```text
+------------------------------------------------------------------------+
| FR Studio | Level title | Draft r7 | Save | Compile | Submit review    |
+------------------------+-----------------------------------------------+
| Source video           | Musical timeline                              |
| full level duration    | bar ruler / beat ruler / playhead             |
| play pause seek loop   | Lane 1 ----[note]---[note]---[chord]----      |
|                        | Lane 2 -------[note]------[hold]----------      |
+------------------------+-----------------------------------------------+
| MIDI tracks/channels   | Inspector                                     |
| source counts          | tick, bar, beat, subdivision, pitch           |
| assignment controls    | MIDI time, level time, source-video time      |
+------------------------+-----------------------------------------------+
| MIDI offset | zoom | density | warnings | runtime preview             |
+------------------------------------------------------------------------+
```

### 7.3 Required operations

- obtain direct-upload authorization from Cloud API;
- upload source video and MIDI directly to object storage;
- wait for asset metadata and playback readiness;
- confirm the full playback-video duration used by the level;
- inspect MIDI format, PPQ, tempo, meter, tracks, channels, notes, velocities, and duration;
- create one to five lanes;
- assign tracks/channels/pitch ranges to lanes;
- see unassigned, overlapping, and out-of-level notes;
- inspect canonical subdivision and time for any prospective target;
- set a constant MIDI offset with numeric input and small nudges;
- preview the exact runtime component with draft geometry;
- save mutable draft settings;
- request authoritative server compilation;
- view compile validation, hashes, counts, and canonical JSON;
- submit a successful compile revision to Cloud Lab review.

### 7.4 Not in Studio MVP

- drawing, moving, deleting, or recording MIDI notes;
- piano-roll composition;
- arbitrary video editing or export;
- time stretching;
- AI or GPU generation;
- level launch or invitation management;
- player accounts, score administration, or cosmetics.

Those capabilities can arrive later without changing the Studio-to-compiler contract.

## 8. Cloud Lab PRD

Cloud Lab is the administrative control plane at a separate operator-only URL:

```text
https://lab.fizzranked.com
```

### Required areas

| Area | MVP capability |
|---|---|
| Dashboard | Counts and failures for levels, assets, compiles, launches, runs |
| Levels | Create level, set author credit, inspect lifecycle, open Studio |
| Assets | View hash, technical metadata, processing state, ownership |
| Versions | Compare hashes/counts, validate, preview exact runtime |
| Launch | Evaluate launchability, create/pause/retire private challenge |
| Access | Create, revoke, expire, and inspect invite grants |
| Runs | Inspect raw/server result summary and score ownership |
| Accounts | View player/operator records, manage operator access, and disable product access |
| Metrics | Invite opens, starts, completions, retries, claims, technical failures |
| Audit | Who changed role, project, version, visibility, launch, or invitation |

### Launchability

Cloud Lab computes—not hand-waves—a checklist:

- source and playback assets are `READY`;
- canonical annotation validates under a supported schema;
- annotation, MIDI, and video hashes are present;
- at least one and no more than five lanes exist;
- at least one playable target exists;
- every target lies inside the full level duration;
- runtime and scorer versions are supported;
- a private invite policy exists;
- level rights/ownership attestation is recorded;
- visibility equals `PRIVATE`.

Only after every gate passes may `Challenge.status` become `LIVE`.

### Studio relationship

For MVP, “open an instance of Studio” means Cloud Lab creates or resumes the `StudioProject` and opens the standalone Studio URL with the same authenticated user and project id.

Do not iframe the entire authoring application into Cloud Lab initially. Cross-frame authentication, focus, file upload, and navigation add complexity without proving the product. Cloud Lab may embed the stripped runtime preview because that surface is intentionally isolated.

## 9. Fizz Level Runtime PRD

### 9.1 Bootstrap

The runtime starts from a permissioned challenge URL, never a raw database id alone.

Conceptual request:

```text
GET /v1/challenges/:slug/bootstrap
```

Authorization may be an authenticated user grant or redeemed private invite token. The response contains:

```text
challenge id and status
exact levelVersion id + annotation hash
annotation or short-lived annotation URL
short-lived seekable playback-video URL
runtime version and ruleset
presentation defaults
guest/user session state
short-lived run submission token
```

The bootstrap never returns Studio mapping drafts, storage credentials, admin permissions, or unrelated account data.

### 9.2 Clock

The playback video is the media authority. Runtime level time is:

```text
levelTimeMs = video.currentTime * 1000
```

The runtime anchors a high-resolution monotonic clock to the video during playback and resynchronizes on play, pause, seek, buffering, or visibility changes.

Targets are positioned from timestamps:

```text
x = hitLineX + (target.levelTimeMs - nowLevelTimeMs) * pixelsPerMs
```

CSS position is never a scoring input.

### 9.3 Input and score

The runtime records raw lane inputs plus clock anchors and locally produces immediate judgements with a versioned shared scorer.

At run completion:

1. client submits the raw input envelope, not merely a claimed score;
2. Cloud API loads the exact level version and ruleset;
3. server validates ordering, bounds, launch permission, version hashes, and token;
4. server runs the same scorer package;
5. server stores its recomputed judgements and score;
6. client/server disagreement marks the run invalid and records diagnostics.

“Cloud verified” in MVP means the cloud reproduced the score from the submitted event log. It does **not** prove the browser or human was cheat-free. Anti-cheat and competitive attestation are later work.

### 9.4 Presentation contract

The runtime accepts noncanonical presentation inputs:

- lane colors/theme tokens;
- avatar and cosmetic layer;
- hit sound set;
- background overlays;
- note skin;
- accessibility settings;
- key bindings;
- travel speed and zoom.

These may change rendering and sound only. They may not change:

- target existence or time;
- lane identity;
- playback-video duration;
- judgement windows;
- ruleset;
- score calculation.

Any modifier that changes those fields is gameplay configuration and requires its own versioned challenge/ruleset, not a cosmetic profile.

## 10. FizzRanked frontend PRD

Suggested MVP URL:

```text
https://fizzranked.com/c/:challengeSlug?invite=:opaqueToken
```

### Guest flow

1. Redeem private invite.
2. See level title, author credit, duration, controls, and a Play action.
3. Enter runtime without account creation.
4. Complete run.
5. Receive server-recomputed result.
6. Choose `Save my score`.
7. Create or sign into account.
8. Claim the eligible guest run.

The post-score account prompt must clearly say that the score exists temporarily and explain its claim expiry.

### Signed-in flow

MVP signed-in navigation may contain:

- `Invited` — private challenges granted to the user;
- `Recent runs` — claimed attempts;
- `Internal levels` — visible only to active operators, deep-linking to Lab or Studio;
- `Profile` — identity and minimal presentation settings.

Cosmetics, passes, public catalog, following, feeds, and paid Pro gating are represented as future frontend layers, not MVP acceptance requirements.

## 11. Accounts, roles, and permissions

All surfaces use one identity system and one user id namespace. Separate URLs do not mean separate user databases.

### Roles

Studio and Cloud Lab are private backend tools for one to three trusted people. Alpha does not model a creator SaaS, teams, organizations, or per-level memberships.

| Role | Capabilities |
|---|---|
| Guest | Redeem invite, bootstrap challenge, create temporary run, claim after sign-up |
| Player | Guest capabilities plus owned runs and user-targeted invites |
| Operator | Access all Studio and Cloud Lab levels; author, compile, review, launch, pause, and inspect |
| Admin | Operator capabilities plus grant/revoke operator access and disable accounts |

MVP begins with one bootstrap Admin and may add at most a few Operators. Ordinary accounts are Players by default and have no role row. Permissions still live in the server data model so UI hiding is not the security boundary.

### Custom login surfaces

- `lab.fizzranked.com/login` — operator-facing branded login;
- `studio.fizzranked.com/login` — operator-facing branded login or shared redirect;
- `fizzranked.com/login` — player login and post-run claim.

Every privileged API action rechecks the server session and permission. An admin-looking frontend route grants nothing by itself.

### Auth decision

Use Better Auth with its Drizzle adapter, backed by the selected Neon Postgres database:

- email/password or email-based login;
- server sessions;
- user/account/session tables in the same managed Postgres;
- custom pages remain fully owned by FizzRanked.

Do not build password hashing, reset tokens, session rotation, or OAuth security from scratch.

The four generated core models are physically named `auth_users`, `auth_sessions`, `auth_accounts`, and `auth_verifications`. FizzRanked operator permission lives separately in `operator_access`; a valid session alone never grants backend access. The implementation smoke test validates cross-subdomain sessions and account claim—it does not reopen provider selection. Supabase is not an MVP dependency.

The complete table contract is [DATA-MODEL.md](DATA-MODEL.md).

## 12. Guest run claim

Guest play requires a first-class temporary identity, not an anonymous score floating in local storage.

```text
GuestSession
  id
  challengeGrantId
  secure cookie / device-bound secret hash
  createdAt
  expiresAt

RunClaim
  runId
  claimTokenHash
  expiresAt
  claimedByUserId?
  claimedAt?
```

Rules:

- a guest run is submitted before sign-up;
- the server returns a one-time claim capability;
- the run remains immutable;
- sign-up/sign-in consumes the capability and assigns `userId` transactionally;
- a run can be claimed once;
- expired or already-claimed capabilities fail closed;
- account creation does not recalculate or improve the score.

## 13. Level lifecycle

```text
DRAFT
  -> ASSET_PROCESSING
  -> AUTHORING
  -> REVIEW_READY
  -> PRIVATE_LIVE
  -> PAUSED
  -> RETIRED

PUBLIC_LIVE exists in schema but transition is disabled in MVP.
```

Important invariants:

- only Cloud Lab transitions launch state;
- Studio may create compile revisions but not launch them;
- a challenge points to exactly one immutable level version;
- changing level geometry requires a new version and an explicit challenge update or new challenge;
- old runs always resolve their original version;
- pausing blocks new bootstraps but preserves audit and historical runs;
- retiring does not delete assets automatically.

## 14. API boundary

The exact protocol may be REST or typed RPC. The following capabilities must exist independently of frontend framework.

### Authoring and assets

```text
POST   /levels
POST   /levels/:id/studio-project
POST   /assets/upload-authorization
POST   /assets/:id/complete
GET    /studio-projects/:id
PATCH  /studio-projects/:id/draft
POST   /studio-projects/:id/compile
GET    /compile-revisions/:id
POST   /compile-revisions/:id/submit-review
```

### Review and launch

```text
GET    /levels/:id/launchability
POST   /levels/:id/versions/:versionId/approve
POST   /challenges
POST   /challenges/:id/launch-private
POST   /challenges/:id/pause
POST   /challenges/:id/retire
POST   /challenges/:id/invites
DELETE /invites/:id
```

### Play and runs

```text
POST   /challenge-invites/redeem
GET    /challenges/:slug/bootstrap
POST   /runs
POST   /runs/:id/complete
POST   /runs/:id/claim
GET    /runs/:id
```

### Administration

```text
GET    /admin/accounts
PATCH  /admin/accounts/:id/roles
GET    /admin/metrics
GET    /admin/audit-events
```

Every write is idempotent or carries an idempotency key. Compile, launch, run completion, and claim operations must be safe against browser retries.

## 15. Data and audit requirements

The controlling theoretical schema, table ownership, constraints, transaction boundaries, indexes, and deferred tables are defined in [DATA-MODEL.md](DATA-MODEL.md).

Postgres is the system of record for accounts, permissions, level lifecycle, versions, challenges, invites, runs, and audit events.

Private object storage is the system of record for video/MIDI bytes and optional exported canonical artifacts.

Required database constraints include:

- verified SHA-256 before an asset becomes ready, with deduplication only under an explicit policy;
- unique level version number per level;
- immutable version rows after creation;
- challenge foreign key to one version;
- one canonical annotation hash per immutable version;
- one claim per run;
- invite usage and revocation checks performed transactionally;
- append-only audit event for privileged transitions.

Audit events record actor, action, target, prior/new state summary, request id, and time. They do not record passwords, session secrets, raw invite tokens, or signed asset URLs.

## 16. Monorepo

A TypeScript workspace monorepo is recommended because the core risk is contract divergence, not service scale.

```text
fizzranked/
  apps/
    studio/             FR Studio
    cloud-lab/          administrative control plane UI
    web/                consumer FizzRanked frontend
    runtime-host/       stripped hosted Level Runtime
    api/                Cloud API, auth routes, server scorer
    media-worker/       optional metadata/remux worker
  packages/
    contracts/          API and domain types
    db/                 schema, migrations, repositories
    auth/               sessions and permission checks
    midi/               parser adapter + normalized MIDI IR
    level-compiler/     deterministic MIDI -> Fizz geometry
    level-schema/       schema, validator, canonical hash
    runtime-core/       clock, input state, target matcher
    scorer/             browser/server deterministic scorer
    runtime-ui/         horizontal tape component
    ui/                 FizzRanked primitives and shells
    config/             lint, TypeScript, test, build config
  fixtures/
    asu-alpha/
  docs/
```

Each app may deploy independently from the same commit. Shared packages are versioned by the monorepo lockfile and build provenance.

### Dependency rules

```text
studio -> contracts, midi inspection, runtime-ui preview
cloud-lab -> contracts, runtime-ui preview
web -> contracts, runtime-ui
runtime-host -> runtime-ui
runtime-ui -> runtime-core, level-schema
api -> contracts, db, auth, level-compiler, level-schema, scorer

runtime-core -X-> db, auth, Studio, Cloud Lab
scorer -X-> browser DOM, CSS, video element
web -X-> level-compiler, MIDI parser
```

## 17. Loreth reuse decision

Local inspection on 2 November 2026 found:

- `/Users/gallagher/Documents/Web/loreth-ui` is a private React/Tailwind design-system package with primitives, data tables, pagination, auth shell, dashboard shell, and tri-pane shell;
- `/Users/gallagher/Documents/Web/Loreth` is the larger backend/runtime project and currently uses Express plus Supabase.

MVP policy:

- reuse or port `loreth-ui` visual primitives after a dependency/API audit;
- the tri-pane shell is a strong Studio candidate;
- dashboard, table, status, pagination, and auth shells are strong Cloud Lab candidates;
- do not import Loreth market-domain code;
- do not inherit its Supabase architecture when this PRD selects product-owned auth plus managed Postgres;
- extract patterns through explicit shared packages, not filesystem cross-imports;
- review branding tokens before assuming Loreth visuals are the final FizzRanked consumer identity.

## 18. Hosting and deployment

### Recommended MVP topology

| Component | Selected home |
|---|---|
| Studio, Cloud Lab, FE, runtime host | Separate Vercel projects from one monorepo |
| Cloud API/auth | Vercel Node functions near the database |
| Relational data | Neon Postgres with Drizzle migrations |
| Authentication | Better Auth on the same Neon database |
| Video/MIDI | Private Cloudflare R2 behind short-lived authorized delivery |
| Direct uploads | Browser-to-R2 presigned `PUT` after API authorization |
| Media metadata/remux | Small asynchronous worker or bounded function after upload |
| GPU inference | None |

Suggested domains:

```text
fizzranked.com             consumer frontend
play.fizzranked.com        optional runtime host
studio.fizzranked.com      FR Studio
lab.fizzranked.com         Cloud Lab
api.fizzranked.com         Cloud API
```

### Upload rule

Video must not pass through a normal Vercel Function request. Vercel documents a 4.5 MB Function request/response payload limit; the ASU file is about 16 MB. Use a short authorization request followed by direct browser upload to object storage.

### Video readiness

The ASU source is H.264 video plus AAC audio in a MOV/MP4-family container. For broad browser behavior, ingest may create a playback `.mp4` derivative.

MVP processing order:

1. inspect container, codecs, duration, dimensions, and streams;
2. if already H.264/AAC, remux without re-encoding when necessary;
3. store immutable source and playback hashes;
4. reject unsupported codecs with a clear error rather than silently launching an unplayable level;
5. defer general transcoding infrastructure until a real fixture requires it.

The original source and playback derivative are different assets. The level version binds the playback asset actually served.

### Private media

Private challenge permission must cover the video bytes, not only the annotation API. The media layer must support:

- short-lived authorized URLs or an authenticated seekable proxy;
- HTTP range requests for video seek;
- revocation through challenge/session expiry;
- immutable content-addressed paths;
- no permanent public URL masquerading as privacy through obscurity.

Cloudflare R2 is selected. The API issues short-lived presigned operations for one private object; the browser uploads and plays directly against R2. Vercel Functions never proxy media bytes. P1 validates CORS, expiry, and range seeking without reopening the storage decision.

## 19. Cost posture

MVP has no GPU or model-hosting cost. Primary cost drivers are:

```text
monthly fixed platform/team plan
+ database compute/storage
+ object storage GB-month
+ video delivery GB
+ function CPU/memory/invocations
+ transactional email
+ optional media remux/transcode compute
```

Video delivery will dominate variable cost before MIDI compilation or scoring. Track bytes delivered per completed run from day one.

The dated planning estimate in [COST-MODEL.md](COST-MODEL.md) models direct private R2 media delivery, Neon, Better Auth, and Vercel applications/functions. Re-check provider pricing before launch; do not change the transfer topology to proxy video through Vercel.

Do not split services or add queues for hypothetical scale. Add them only when compile duration, media processing, or traffic evidence requires it.

## 20. Metrics

### Product funnel

- level created;
- Studio opened;
- both assets ready;
- first successful compile;
- review submitted;
- private challenge launched;
- invite opened;
- play started;
- run completed;
- retry started;
- save-score selected;
- account created;
- run claimed.

### System health

- upload failure by cause;
- asset processing time;
- compile duration and validation failures;
- client/server scorer agreement;
- runtime buffer/resync events;
- media delivery bytes and failures;
- run submission/claim retries;
- authorization denial by route and reason.

### Alpha qualitative evidence

- Do the first 9.6 seconds of notes feel synchronized with the ASU video?
- Can a player understand the one-lane note pattern?
- Can they explain a miss?
- Do they retry?
- Does the post-score account prompt feel earned rather than obstructive?

## 21. Security and privacy baseline

- private-by-default object storage and level visibility;
- server-side authorization on every privileged action;
- secure, HTTP-only, same-site session cookies where possible;
- hashed invite and claim tokens;
- short expiry for runtime bootstrap and media URLs;
- verified email before a claimed score becomes durable account data;
- rate limits on login, invite redemption, bootstrap, and run submission;
- upload MIME/extension/size validation plus technical inspection;
- no raw storage credentials in clients;
- no passwords, raw tokens, signed URLs, or full input logs in ordinary logs;
- audit trail for roles, versions, launch, pause, retire, invitations, and account disables;
- backups and migration discipline before external playtests.

Separate admin URLs improve clarity and attack-surface organization, but only server authorization protects admin actions.

## 22. MVP build order

### P0 — contracts and fixture

- freeze the domain vocabulary and database ids;
- update Fizz annotation so MIDI end-of-track does not end the level;
- implement exact MIDI fixture expectations;
- confirm the ASU tape begins at level time zero;
- freeze runtime/scorer envelopes.

### P1 — cloud foundation

- monorepo skeleton and shared contracts;
- Postgres schema and migrations;
- Better Auth integration and operator-access checks;
- private R2 storage adapter;
- direct upload authorization;
- level/project/asset APIs;
- audit events.

### P2 — Studio

- Cloud Lab creates level and project;
- video/MIDI upload and readiness;
- full-video duration and MIDI offset;
- MIDI inspector and lane mapper;
- draft preview;
- authoritative compile and revision inspector;
- submit for review.

### P3 — runtime and server scorer

- runtime bootstrap;
- full-video playback and horizontal tape;
- input capture and local scorer;
- server recomputation;
- run result record;
- Studio/Lab exact-version preview.

### P4 — Cloud Lab launch

- launchability checklist;
- version approval;
- private challenge lifecycle;
- invite create/revoke;
- run/account/metric inspection.

### P5 — consumer frontend and claim

- private challenge landing;
- guest session and play;
- server result;
- post-score sign-up/sign-in;
- atomic run claim;
- invited and recent-run views.

### P6 — ASU MVP witness

- complete the founder flow end to end;
- issue a real private link;
- play on at least two browser/device profiles;
- prove compile identity and client/server score agreement;
- run the first small human playtest;
- record `continue`, `revise`, or `stop`.

## 23. MVP acceptance criteria

The MVP is complete only when all of the following are true:

- Cloud Lab creates the ASU level and opens its Studio project.
- Studio uploads the exact source video and attached MIDI through authorized direct upload.
- Studio binds the full 105.38-second video and uses zero MIDI offset without time warping.
- Studio displays 100 BPM and 4/4 across the full video, with 31 source notes confined to the first 9.6 seconds.
- Studio maps the source to at least one lane and produces a valid canonical version.
- Repeating the authoritative compile with the same inputs produces byte-identical annotation.
- Cloud Lab shows the exact hashes, validation report, launchability, and private-only state.
- Cloud Lab generates and can revoke a private invite.
- An invited guest can open the consumer frontend and play without an account.
- The runtime plays the full source video, shows the continuing empty meter after 9.6 seconds, and binds every target to the immutable level version.
- The server recomputes the result from raw inputs using the exact scorer/ruleset version.
- A guest can create/sign into an account after the result and claim the run exactly once.
- Cloud Lab can inspect the resulting account, challenge, run, score, and product funnel events.
- No Beta automated-authoring service, GPU, public catalog, payment, or Pro entitlement is required.

## 24. Explicitly later

- MIDI note creation and editing;
- piano-roll or DAW authoring;
- automated lane/difficulty generation beyond deterministic suggestions;
- raw-media transient detection or MIDI generation;
- GPU/model workers;
- public levels and public search;
- final ranked validity and anti-cheat;
- leaderboards, matchmaking, ghosts, or multiplayer;
- paid Pro, passes, storefront, or billing;
- production cosmetic economy;
- creator organizations and team billing;
- third-party iframe SDK.

## 25. Remaining implementation decisions

These decisions do not change the product loop, but they must be closed during P0/P1:

1. Whether H.264/AAC MOV is played directly or always remuxed to MP4.
2. Better Auth email/password versus email-link/OTP for player claim; operators may need a stronger policy.
3. Exact Vercel/Neon production region pairing.
4. First runtime control mapping and diagnostic judgement windows.
5. Which `loreth-ui` components are ported versus used as a package dependency.
6. Transactional email provider for verification/recovery if the chosen auth method needs it.

None of these reopens audio inference as MVP scope.

## 26. Sources for current infrastructure assumptions

Reviewed 2 November 2026:

- [Vercel Function limits](https://vercel.com/docs/functions/limitations) — request/response payload limits, memory, and duration.
- [Postgres on Vercel](https://vercel.com/docs/postgres) — current Marketplace model; legacy Vercel Postgres is no longer offered.
- [Neon Vercel-managed integration](https://neon.com/docs/guides/vercel-managed-integration) — environment injection and preview branches.
- [Better Auth installation](https://better-auth.com/docs/installation) — Postgres/SQLite/MySQL and ORM adapters.
- [Better Auth database model](https://better-auth.com/docs/concepts/database) — user, session, account, verification, migrations.
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) — direct private upload/playback authorization.
