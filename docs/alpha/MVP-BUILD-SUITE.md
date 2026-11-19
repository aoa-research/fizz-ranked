# MVP build suite

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Owns:** sequencing, working locks, file ownership, and Composer 2.5 track prompts for the Platform MVP  
**Does not own:** product scope, table shapes, MIDI math, or annotation fields  
**Reads with:** [PRD](PRD-PLATFORM-MVP.md), [DATA-MODEL](DATA-MODEL.md), [FIZZ-ANNOTATION](FIZZ-ANNOTATION.md), [MIDI-COMPILER](MIDI-COMPILER.md), [ASU fixture](fixtures/ASU-ALPHA-FIXTURE.md), [BOOTSTRAP](BOOTSTRAP.md)

For Topology, use the [PRD registry](PRD-REGISTRY.md) for deliverable IDs, ownership, and integration dependencies. The tracks below document the earlier platform plan.

The large build is P2–P6 in the PRD: Studio, compiler, runtime, Cloud Lab launch, guest play, and claim. This document is the todo list and the parallel suite for that build.

Run **S first, alone**. Then run **A, B, C, and D together**. Run **E only after A and C have merged**. Do not start E beside A.

**Track I** is the exception. It is a placeholder page pass only. It may exist before S. It does not satisfy any Track E checkbox, and later E agents replace the dummy data with real API calls. See [Track I](#12-track-i--initialization-surface).

## 0. Baseline already in the tree

| Done | Where |
|---|---|
| Neon `fizz-ranked`, PG 16, `aws-us-west-2` | [BOOTSTRAP](BOOTSTRAP.md) |
| Private R2 `fizz-ranked-alpha-media`, `fizz-ranked-alpha-exports`; `r2.dev` off | BOOTSTRAP |
| Email Sending `login@fizzranked.com` | `packages/email` |
| Better Auth on `apps/api`, UUID ids | `packages/auth` |
| Tables `auth_*`, `profiles`, `operator_access`, `assets` | `packages/db` migration `0000` |
| Bootstrap `ADMIN` `admin@aoa.capital` | Neon `operator_access`; password in gitignored `.bootstrap-admin.txt` |
| Vercel project `fizz-ranked` on AOA Research | project only; env not pushed |

Not in the tree: `contracts`, `midi`, `level-schema`, `level-compiler`, `scorer`, `runtime-core`, `runtime-ui`, `storage`, `ui`, `studio`, `cloud-lab`, `web`, `runtime-host`, and tables `levels` through `idempotency_keys`.

Operator leftovers stay human. They are listed at the bottom of [BOOTSTRAP](BOOTSTRAP.md): 2FA, Workers spend-policy allowlist, Vercel env, DNS. Agents do not block on them.

## 1. Working locks

These close [PRD §25](PRD-PLATFORM-MVP.md). Tracks code against this table. A change here is a one-line edit to this section plus the contract package, not a redesign.

| # | Lock | Value |
|---|---|---|
| L1 | Playback media | Probe the ASU MOV in Chrome and Safari. If H.264/AAC range-seek works, the playback asset hash equals the source hash. If it does not, one `ffmpeg -c copy` remux to `.mp4` becomes a second asset. No transcode farm and no media-job table. |
| L2 | Player auth | Email + password on the existing Better Auth instance. A run claim commits only when `auth_users.email_verified` is true. Verification and reset mail use `packages/email` (`login@fizzranked.com`). Operators use the same method. |
| L3 | Region | Neon stays `aws-us-west-2`. Vercel function region for `apps/api` is `pdx1`. |
| L4 | Ruleset `fizz-judge-1` | One onset judgement per target. Nearest unjudged target on that lane inside the outer window. `perfect` ≤ 50 ms, `good` ≤ 100 ms, `hit` ≤ 150 ms, `miss` if nothing matches by +150 ms. Timestamps only; CSS `x` is not an input. Windows live in the ruleset, not in the annotation, so they can change without a recompile. |
| L5 | Keys | Lane index 0..4 maps to `KeyD`, `KeyF`, `KeyJ`, `KeyK`, `KeyL`. Digit keys `Digit1`..`Digit5` are aliases. ASU’s single lane is index 0. Bindings are presentation; they do not enter the annotation hash. |
| L6 | UI kit | Do not import `/Users/gallagher/Documents/Web/loreth-ui` or Loreth’s Supabase backend. Track D may port primitives into `packages/ui` after an audit. Consumer chrome uses the FR mark, not Loreth branding. |
| L7 | Email provider | Closed. Cloudflare Email Sending. |

Brand files to copy into `packages/ui/brand/` during D:

```text
bubble (light):  assets/fizzranked-logo-f7122222-6ba1-4ff5-ac0b-f0b4342b62c2.png
solid (dark):    assets/fizzranked-logo-nobg-58ec2487-ed40-4365-9767-de130bfd70ca.png
```

Those paths are under the Cursor project assets folder. Commit copies under `packages/ui/brand/`. Do not hotlink the Cursor cache.

## 2. Collision rules

1. One track owns a directory. Another track may import the package; it may not edit it.
2. `packages/contracts` is written by **S only**. Later tracks open a short follow-up if a type is missing. They do not edit it in parallel.
3. `packages/db/src/schema.ts` and `packages/db/drizzle/` are written by **S only**.
4. No track adds organizations, billing, public catalog, leaderboards, normalized note tables, job queues, GPU tables, or a generic settings table. [DATA-MODEL §16](DATA-MODEL.md) already forbids them.
5. No track parses MIDI inside `runtime-core`, `scorer`, `web`, or `runtime-host`.
6. No track puts the 16 MB ASU video or the raw invite secret in git. Fixtures store hashes and expected JSON.
7. Secrets stay in `.env.local` and Vercel. Never commit `.env.local`, `.bootstrap-admin.txt`, or `spend-policy-token.txt`.
8. Each track ends with `pnpm` tests for the packages it owns. It does not drive the whole monorepo build unless it is S or the final witness.

```text
S  (alone)
        |
        +-- A midi + compiler + schema package
        +-- B runtime-core + scorer + runtime-ui
        +-- C Cloud API domain routes
        +-- D packages/ui + brand
                |
                v
        E1 studio   E2 cloud-lab   E3 web + runtime-host
                |
                v
        W  ASU witness (one person, two browsers)
```

## 3. Track S — serial gate

**Start:** now. **Blocks:** A, B, C, E.  
**Model:** one Composer 2.5 agent. Do not parallelize S with itself.

**Owns**

```text
packages/contracts/**
packages/db/**
packages/storage/**
packages/config/**          # only if a shared tsconfig is actually required
apps/api/vercel.json        # region pdx1
apps/api/app/api/health/**
```

**Must not touch:** `packages/midi`, `packages/level-compiler`, `packages/level-schema`, `packages/scorer`, `packages/runtime-core`, `packages/runtime-ui`, `packages/ui`, `apps/studio`, `apps/cloud-lab`, `apps/web`, `apps/runtime-host`. Leave `apps/api/app/api/auth/**` behavior alone except the email-verified claim rule documented in contracts.

**Todos**

- [ ] Add `packages/contracts` and export the locked names: `fizz-alpha-1`, `fizz-judge-1`, compiler policy ids from [MIDI-COMPILER](MIDI-COMPILER.md) (`fifo-v1`, `exact-tick-v1`, `nearest-ms-half-up-v1`), lane key map L5, and judgement windows L4.
- [ ] Export TypeScript types for the annotation document (mirroring [FIZZ-ANNOTATION](FIZZ-ANNOTATION.md), including full-video duration after MIDI end), the run input envelope (lane events + clock anchors, no claimed score as authority), and the server score result.
- [ ] Export API error codes and idempotency header name used by compile, launch, run submit, and claim.
- [ ] Migration `0001` adds, in [DATA-MODEL §17](DATA-MODEL.md) order: `levels` (no `active_version_id` yet), `studio_projects`, `compile_runs`, `level_versions`, immutable guards, `level_version_reviews`, `rights_attestations`, then `levels.active_version_id`, then `challenges`, `challenge_access_grants`, `guest_sessions`, `runs`, `run_claims`, `product_events`, `audit_events`, `idempotency_keys`.
- [ ] Indexes and uniqueness from [DATA-MODEL §13](DATA-MODEL.md). `challenges` reject `PUBLIC` visibility in a check constraint.
- [ ] Schema tests from [DATA-MODEL §18](DATA-MODEL.md) that can run without the compiler: duplicate version numbers, cross-level challenge, public launch rejected, one-use grant, double claim, immutable version update rejected, operator role not client-writable.
- [ ] `packages/storage`: S3-compatible R2 client. Presign one `PUT` and one `GET` for one object key, TTL ≤ 15 minutes. Keys are UUIDs or content hashes. No public URL builder.
- [ ] Storage unit tests with a mocked signer. Do not upload the ASU file in CI.
- [ ] Set API function region to `pdx1` in `apps/api/vercel.json`.
- [ ] `pnpm db:generate` / migration applies cleanly against a throwaway database or the existing Neon branch if that is the project’s migrate target. Do not seed ASU bytes.

**Done when:** `packages/contracts` builds, migration `0001` applies, schema tests pass, and a presign call returns a URL that expires. Hand the contract package version (git sha) to A, B, and C.

**Prompt**

```text
You are Track S of docs/alpha/MVP-BUILD-SUITE.md. Read that file, DATA-MODEL.md §3 and §11–§18, FIZZ-ANNOTATION.md, and PRD §25 as locked by the suite’s working locks. Implement only the directories Track S owns. Do not start Studio, the compiler, or the player. Do not add tables listed in DATA-MODEL §16. Finish every Track S checkbox and leave the suite checkboxes updated.
```

## 4. Track A — MIDI, annotation schema, compiler

**Start:** after S merges. **Parallel with:** B, C, D.  
**Owns**

```text
packages/midi/**
packages/level-schema/**
packages/level-compiler/**
fixtures/asu-alpha/**       # hashes, expected summary JSON, tiny synthetic MIDI only
```

**Must not touch:** `packages/db`, `packages/contracts` (import only), `apps/**`, `packages/runtime-*`, `packages/scorer`, `packages/storage`.

**Todos**

- [ ] `packages/midi`: format 0/1 PPQ import; reject format 2 and SMPTE; tempo and meter maps; FIFO note pairing (`fifo-v1`); warnings for dangling notes. Golden test includes the ASU facts: format 0, PPQ 480, 600000 µs/quarter, meter `4,2,24,8`, 31 notes, pitch 48, end tick 7680, duration 9600 ms. Use a checked-in copy of the 337-byte MIDI or a test that reads it from an env path and skips when absent. Do not commit the video.
- [ ] `packages/level-schema`: parse and validate `fizz-alpha-1`. Recompute canonical SHA-256 with `contentHash` and `annotationId` removed. Reject unknown top-level fields, timestamps, local paths, and database ids inside the artifact.
- [ ] `packages/level-compiler`: mapping of one to five lanes, selector overlap refusal, exact-tick grouping, constant `midiOffsetMs`, level duration from playback video, tempo and meter continued through level end, targets only where notes exist. Policies match the annotation generator block.
- [ ] ASU expected compile, with offset 0 and one lane covering channel 0 / pitch 48: `levelDurationMs` 105380, 31 targets, none after 9600 ms, 43 complete 2.4 s bars plus a partial bar, 176 beat starts from 0 through 105000 ms. Compile twice and assert byte-identical JSON.
- [ ] Empty assignment and more than five lanes fail with a stable error code from contracts.

**Done when:** the ASU summary test passes twice with the same hash, and the schema package rejects a mutated annotation.

**Prompt**

```text
You are Track A of docs/alpha/MVP-BUILD-SUITE.md. Read MIDI-COMPILER.md, FIZZ-ANNOTATION.md, and fixtures/ASU-ALPHA-FIXTURE.md. Import types from packages/contracts. Implement packages/midi, packages/level-schema, packages/level-compiler, and fixtures/asu-alpha only. The player must not need a MIDI parser. MIDI end-of-track is not level end. Do not edit the database or any app.
```

## 5. Track B — runtime core, scorer, tape UI

**Start:** after S merges. **Parallel with:** A, C, D.  
**Owns**

```text
packages/runtime-core/**
packages/scorer/**
packages/runtime-ui/**
```

**Must not touch:** `packages/midi`, `packages/level-compiler`, `packages/db`, `packages/contracts` (import only), `apps/**`. `runtime-ui` may import `runtime-core` and `level-schema` types via contracts. If `level-schema` is not merged yet, consume the annotation type from `packages/contracts` only.

**Todos**

- [ ] `packages/scorer`: pure module. Input is annotation targets + ruleset `fizz-judge-1` + ordered lane events with level-time milliseconds. Output is per-target judgement and a summary. No DOM, no `Math.random`, no clock reads inside the score function.
- [ ] Same events in two calls return the same judgements. A case at 40 ms is `perfect`, 80 ms is `good`, 120 ms is `hit`, 200 ms with no earlier hit is `miss`.
- [ ] `packages/runtime-core`: level time is `video.currentTime * 1000`. Resync on play, pause, seek, waiting, and visibility. Input log stores lane, key code, and level time. Scoring never reads element `x`.
- [ ] Windowing: only targets near the playhead are active. Empty tape after 9600 ms still emits beat marks through `levelDurationMs`.
- [ ] `packages/runtime-ui`: horizontal tape, fixed hit line, one to five lanes, bar/beat marks, keyboard map L5. Presentation props (colors, pixels-per-ms, skins) are not passed into the scorer.
- [ ] A node test feeds a fake clock and the ASU-shaped target list (31 targets, then silence) and checks order, miss expiry, and seek.

**Done when:** scorer tests pass in Node with no browser, and a React preview renders five lanes without importing the compiler.

**Prompt**

```text
You are Track B of docs/alpha/MVP-BUILD-SUITE.md. Implement packages/runtime-core, packages/scorer, and packages/runtime-ui. Ruleset fizz-judge-1 and the key map are locked in that doc. The scorer must be identical on server and client, so it cannot touch the DOM or the video element. Do not parse MIDI. Do not edit apps or the database.
```

## 6. Track C — Cloud API domain routes

**Start:** after S merges (schema + storage exist). **Parallel with:** A, B, D.  
**Owns**

```text
apps/api/app/api/v1/**
apps/api/src/**             # repositories and route handlers, if you add this folder
```

**Must not touch:** `packages/db/drizzle/**`, `packages/db/src/schema.ts`, `packages/storage/**` (import only), `packages/auth/src/index.ts` unless a compile error forces a one-line export, `packages/midi`, `packages/level-compiler`, other apps.

Compiler and scorer calls: import the packages. If A or B has not merged, leave a typed seam that accepts their functions and test the transaction with a fixture annotation JSON checked into `apps/api` test fixtures (a few targets, not the video).

**Todos**

- [ ] Operator gate: Studio and Lab routes require a live `operator_access` row (`revoked_at` null). A normal session is not enough.
- [ ] `POST /v1/levels` creates `levels` + `studio_projects` + an audit row in one transaction.
- [ ] Upload: authorize presigned PUT via `packages/storage`, then finish-upload verifies size and SHA-256 and marks the asset `READY`. Idempotent.
- [ ] Draft save bumps `studio_projects` revision and refuses a stale revision.
- [ ] Compile: accept mapping + offset, run the compiler when Track A is present, insert `compile_runs` + immutable `level_versions` only if input hashes still match, audit. Repeating the same fingerprint returns the existing version.
- [ ] Review approve, launchability checklist from [PRD §8](PRD-PLATFORM-MVP.md), private challenge create/pause/retire. `PUBLIC` launch returns the stable error.
- [ ] Invite: store only a hash of the token. Redeem locks the grant, enforces expiry, revocation, and `max_uses`, creates a `guest_sessions` row.
- [ ] `GET /v1/challenges/:slug/bootstrap` returns annotation (or a short-lived URL), a short-lived playback GET, ruleset id, and a one-time submit digest. It does not return mapping drafts or R2 secrets.
- [ ] Run start + submit: recompute with `packages/scorer`, persist server judgements, mark client/server disagreement invalid. Claim consumes `run_claims` once, only after verified email (L2).
- [ ] Product events for the funnel in [PRD §20](PRD-PLATFORM-MVP.md). Audit events for role, version, launch, invite, and disable. No signed URLs or raw tokens in `response_jsonb` or logs.
- [ ] Rate-limit login, invite redeem, bootstrap, and run submit at a small Alpha ceiling.

**Done when:** repository tests cover the transaction list in [DATA-MODEL §12](DATA-MODEL.md) using a database, and a guest session cannot call a Studio route.

**Prompt**

```text
You are Track C of docs/alpha/MVP-BUILD-SUITE.md. Implement /v1 routes under apps/api on top of the schema and storage package Track S merged. Follow DATA-MODEL transaction boundaries. Operator routes check operator_access. Players never receive storage credentials. Do not edit Drizzle schema. Do not build the Studio or Lab UI.
```

## 7. Track D — UI kit and brand

**Start:** anytime after S starts; it has no schema dependency. **Parallel with:** A, B, C.  
**Owns**

```text
packages/ui/**
```

**Must not touch:** domain packages, `apps/**`, Loreth checkouts.

**Todos**

- [ ] Audit `/Users/gallagher/Documents/Web/loreth-ui` for a tri-pane shell, dashboard shell, table, status, pagination, and auth shell. Write the audit as `packages/ui/PORT.md` listing what was ported and what was left behind.
- [ ] Port only presentational primitives. No Supabase, no market domain types, no filesystem imports from the Loreth repo.
- [ ] Copy the two FR marks into `packages/ui/brand/` and export them. Light bubble for light surfaces, solid mark for dark surfaces.
- [ ] Tokens: black, white, and the cyan offset already in the mark. Do not invent a second brand.
- [ ] Story or a single gallery route is optional. A typecheck and a render test of the shell is enough.

**Done when:** `packages/ui` builds with no dependency on Loreth, and the brand files are in git.

**Prompt**

```text
You are Track D of docs/alpha/MVP-BUILD-SUITE.md. Create packages/ui. You may port presentational pieces from the local loreth-ui package after writing PORT.md. Do not import that repo at build time. Do not import Loreth’s backend. Put the FR logos in packages/ui/brand. Do not build Studio, Lab, or the marketing site.
```

## 8. Track E — three apps, after A and C

**Start:** A’s compiler package and C’s `/v1` routes are merged. B should be merged too; if it is not, E3 waits and E1/E2 may only stub the preview.  
Split into three Composer agents with the file fences below. They share `packages/ui`, `packages/runtime-ui`, and `packages/contracts` as imports.

### E1 Studio

**Owns:** `apps/studio/**`  
**Must not touch:** `apps/cloud-lab`, `apps/web`, `apps/api`, compiler internals.

- [ ] Route `/projects/:projectId` only. No “new level” button. Lab creates the project.
- [ ] Surface from [PRD §7.2](PRD-PLATFORM-MVP.md): video preview, timeline, MIDI source list, inspector, offset nudge, save, compile, submit review.
- [ ] Direct upload to the presigned PUT. Poll until the asset is `READY`.
- [ ] Show 100 BPM, 4/4, 31 notes, first-note at zero, empty tape after 9.6 s, full video duration 105.38 s, for the ASU project.
- [ ] Preview uses `runtime-ui` with draft geometry. Compile uses the API, which calls the authoritative compiler.
- [ ] No note drawing, no launch button, no invite UI.

### E2 Cloud Lab

**Owns:** `apps/cloud-lab/**`

- [ ] Operator-only. Areas from [PRD §8](PRD-PLATFORM-MVP.md): dashboard, levels, assets, versions, launch, access, runs, accounts, metrics, audit.
- [ ] Create level deep-links to Studio at the project URL. Do not iframe Studio.
- [ ] Launchability checklist is computed from API fields. Private challenge only. Create, copy, and revoke an invite. The raw token is shown once.
- [ ] Exact-version preview may embed `runtime-ui`.
- [ ] Account screen can see the bootstrap admin and disable product access. It cannot edit a level version’s annotation JSON.

### E3 Web + runtime host

**Owns:** `apps/web/**`, `apps/runtime-host/**`

- [ ] `web` route `/c/:challengeSlug` redeems `invite`, shows title, duration, and Play.
- [ ] Play mounts the runtime host (same package, separate deploy). Guest plays with no account.
- [ ] Submit raw inputs to the API. Render the server result. Client/server mismatch is an invalid run, not a silent overwrite.
- [ ] “Save my score” leads to email/password sign-up or sign-in, then claim. Copy states that the score expires.
- [ ] Signed-in nav: Invited, Recent runs, Profile. Operators also see Internal levels.
- [ ] FR mark from `packages/ui/brand`. No Loreth chrome on this surface.
- [ ] `runtime-host` has no account pages and no MIDI import.

**Done when:** a logged-in operator can walk Lab → Studio → compile → private invite, and a second browser profile can open the invite, finish a run, and claim it once. The second claim fails.

**Prompts**

```text
You are Track E1 of docs/alpha/MVP-BUILD-SUITE.md. Build apps/studio only. Cloud Lab already created the project. Use the Cloud API and packages/runtime-ui. Do not compile MIDI in the browser as the source of truth. Do not add launch or invite controls.

You are Track E2 of docs/alpha/MVP-BUILD-SUITE.md. Build apps/cloud-lab only. Operator-gated. Private challenges only. Show the launchability checklist from the API. Do not iframe Studio.

You are Track E3 of docs/alpha/MVP-BUILD-SUITE.md. Build apps/web and apps/runtime-host. Guest play, server score, then account claim. Use the FR mark. Do not parse MIDI and do not change judgement windows in the UI.
```

## 9. Track W — witness

One person after E. This is [PRD §22 P6](PRD-PLATFORM-MVP.md) and [PRD §23](PRD-PLATFORM-MVP.md).

- [ ] Founder flow on the ASU files (video stays outside git; hash must match the fixture doc).
- [ ] Compile hash stable across two server compiles.
- [ ] Private link plays in Chrome and one other browser or device profile.
- [ ] Full 105.38 s video, notes only in the first 9.6 s, meter continues.
- [ ] Server score matches the client scorer version.
- [ ] Claim once, second claim rejected.
- [ ] Write the result into `fixtures/asu-alpha/WITNESS.md`: `continue`, `revise`, or `stop`, plus annotation hash, level version id, and ruleset id.

## 10. Acceptance (do not reinterpret)

The MVP is done only when every bullet in [PRD §23](PRD-PLATFORM-MVP.md) is true. In particular: no GPU, no public catalog, no payments, and no automated authoring.

## 11. Launch order

| Wave | Tracks | Wait for |
|---|---|---|
| 1 | S | nothing |
| 2 | A, B, C, D | S merged |
| 3 | E1, E2, E3 | A and C merged; E3 also waits for B |
| 4 | W | E merged, Vercel env present, one deployed URL per surface |

Each wave gets its own git branch off the post-S main line (`suite/s`, `suite/a`, `suite/b`, `suite/c`, `suite/d`, then `suite/e1` …). Merge S before opening the wave-2 branches so they do not replay the migration.

## 12. Track I — initialization surface

Placeholder pages so every MVP screen exists and can be clicked. Dummy data only. No API, no auth, no MIDI, no database, no edits to `packages/db`, `packages/auth`, `packages/email`, or `apps/api`.

This pass does not check off Tracks S–E. Later E work replaces the dummy bodies in these same routes.

Shared visual rules:

- Next.js 15 App Router, React 19, TypeScript. Match `apps/api` dependency ranges (`next ^15.5.6`, `react ^19.2.0`).
- Self-contained CSS in the app. Do not create `packages/ui` here (that remains Track D).
- Black, white, and cyan (`#3df0ff`) taken from the FR mark. Light bubble logo on light pages, solid logo on dark pages.
- A visible `Placeholder` label on every screen.
- Dummy ASU facts where a level is shown: title `ASU Alpha`, video `105.38s`, MIDI `9.6s`, `100 BPM`, `4/4`, `31` notes, pitch `C3`, offset `0`, visibility `PRIVATE`, operator `admin@aoa.capital`.
- Each app has a nav that links to every route it owns.
- Do not run a repo-root `pnpm install`. Do not edit `pnpm-lock.yaml`, the root `package.json`, or another app.
- Do not start a dev server.
- Logo sources (copy into that app’s `public/`):

```text
public/brand/fr-bubble.png  ← assets/fizzranked-logo-f7122222-6ba1-4ff5-ac0b-f0b4342b62c2.png
public/brand/fr-solid.png   ← assets/fizzranked-logo-nobg-58ec2487-ed40-4365-9767-de130bfd70ca.png
```

Those files live under the Cursor project assets directory for this workspace.

| App | Package | Port | Owns |
|---|---|---|---|
| Studio | `@fizzranked/studio` | 3001 | `apps/studio/**` |
| Cloud Lab | `@fizzranked/cloud-lab` | 3002 | `apps/cloud-lab/**` |
| Web | `@fizzranked/web` | 3003 | `apps/web/**` |
| Runtime host | `@fizzranked/runtime-host` | 3004 | `apps/runtime-host/**` |

`apps/api` stays the service on port 3000. It is not a product surface.

### I1 Studio

`pnpm-workspace.yaml` already includes `apps/*`, so this app does not need a workspace edit.

- [x] `/` operator sign-in (email + password fields, no submit logic)
- [x] `/projects/asu-alpha` the PRD §7.2 desk: video preview, transport, musical timeline with one dummy lane of notes then empty tape, MIDI source list, inspector, offset, Save, Compile, Submit review
- [x] `/projects/asu-alpha/unauthorized` and a missing-project state at `/projects/missing`

### I2 Cloud Lab

Shell nav across:

- [x] `/` dashboard counts
- [x] `/sign-in`
- [x] `/levels` and `/levels/new` and `/levels/asu-alpha`
- [x] `/assets` and `/assets/asu-video`
- [x] `/levels/asu-alpha/versions` and `/levels/asu-alpha/versions/v1`
- [x] `/levels/asu-alpha/launch` with the §8 checklist rendered as passed/failed dummies, private only
- [x] `/access` and `/access/invite-demo` (token shown once as a fake value)
- [x] `/runs` and `/runs/run-demo`
- [x] `/accounts` and `/accounts/admin`
- [x] `/metrics`
- [x] `/audit`

### I3 Web

- [x] `/` private-invite landing. No public catalog, no level grid.
- [x] `/c/asu-alpha` challenge landing with Play
- [x] `/c/asu-alpha/play` link out to the runtime host placeholder (`http://localhost:3004`)
- [x] `/c/asu-alpha/result` server-result dummy and “Save my score”
- [x] `/sign-in` and `/sign-up` email + password
- [x] `/invited`
- [x] `/runs`
- [x] `/internal` operator deep links to Lab and Studio on localhost
- [x] `/profile`

### I4 Runtime host

- [x] `/` stripped player: full-video frame, hit line, one lane, a few dummy targets, beat marks, then an empty-tape region, keyboard hint `D F J K L`, result stub
- [x] No account pages and no MIDI import

### I5 Parent follow-up

- [x] One root `pnpm install` after the four apps exist
- [x] Click through every route above. All Lab and web routes returned 200 with a Placeholder label. Launch checklist and Save-my-score → sign-up were exercised in the browser.
