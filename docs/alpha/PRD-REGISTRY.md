# FizzRanked PRD registry

- **Status** `alpha-active`
- **Owns** PRD IDs, deliverables, integration ownership, and prerequisites
- **Scope** [Phase 1 — Topology](ROADMAP.md#phase-1--topology)

- [x] Publish the Topology roadmap and numbered PRD registry.
- [ ] Write the eight implementation PRDs and resolve their open contract decisions.
- [ ] Pass `1.8d` with the hosted ASU challenge and Rust console.

## ID scheme

- `1.1`, `1.2`, `1.3` identify Phase 1 primitives. Each primitive has one owner, one output boundary, and an acceptance check that can run with fixtures or stubs.
- `1.1a`, `1.1b` identify integrations owned by `1.1`. List the exact prerequisite IDs before wiring them together. Keep IDs stable as names and build order evolve. Phase 2 starts at `2.1`.
- Write one PRD per primitive, titled `PRD 1.1 — Fixture and Contracts`. Put the lettered integrations inside it under their own headings. Use `ID | Owns | Inputs → Outputs | Runtime | Requires | Pass` for the PRD brief and each integration.
- Check a primitive when its engineering checklist and isolated acceptance check pass. Check an integration when its pass condition is verified against the named dependencies. Put the test command, fixture hash, or run ID beside each completed item in its PRD.

## Phase 1 primitives

Fixed inputs and launch scope are defined by the [ASU fixture](fixtures/ASU-ALPHA-FIXTURE.md) and [Topology roadmap](ROADMAP.md#phase-1--topology). Use one published chart, one lane, and a `0–10000 ms` play window.

| ID | Primitive | Input → output | Runtime prerequisite | Requires | Pass in isolation |
|---|---|---|---|---|---|
| **1.1** | **Fixture and Contracts** | ASU video + IJ’s MIDI → fixture manifest, media hashes, binding, chart, challenge bootstrap, tap log, score and claim contracts | Fixture files, contract validators | — | The manifest identifies both source files. Shared samples validate and reject incompatible versions. |
| **1.2** | **MIDI Compiler** | Standard MIDI + binding + video metadata → raw note/tempo/meter inspection data and canonical Fizz chart with note provenance | Rust library, local fixture inputs | 1.1 | ASU produces 31 targets on one lane and an identical chart hash on repeat compile. |
| **1.3** | **Playback and Scoring Core** | Frozen chart + ruleset + play window + timestamped taps → judgements and score | Rust core with an injected clock for tests | 1.1 | The same tap log scores identically, and play ends at `10000 ms`. |
| **1.4** | **Cloud Level API** | Asset references + linked project + compiled chart → operator level data and pinned private challenge bootstrap | API, Neon, private R2, operator auth | 1.1 | Seed fixture records using a sample chart. Resolve the approved chart, window, ruleset, and authorized media access from the private link. |
| **1.5** | **Run and Score Claim API** | Authorized challenge context + tap log + optional account session → attempt, server result, and saved score | API, Neon, auth, server scorer adapter | 1.1, 1.3 | With a fixture challenge and test account, submit a run twice and claim it twice. Each operation leaves one result and at most one owner. |
| **1.6** | **Rust Cloud Levels Console** | Operator API responses → level list, ASU detail, linked project, version, challenge, player and run views | Rust desktop shell, HTTP client | 1.1 | Fixture responses populate Cloud Levels → ASU Girlfriend and distinguish guest attempts from claimed scores. |
| **1.7** | **Rust DAW Inspector** | Linked ASU project + compiler output → raw MIDI, staff notation, Fizz tape, shared scrubber | Rust desktop surface, media playback, staff rendering | 1.1, 1.2 | Open local fixture files, scrub all three views together, and trace a Fizz target to its MIDI note. |
| **1.8** | **Web Challenge Player** | Private link + bootstrap + browser taps → one-lane play, results, retry and sign-in/save actions | Web host, browser media/input adapters, Rust browser build | 1.1, 1.3 | With stub API responses, a guest can finish a single-lane attempt and start a fresh one. |

## Engineering checklists

Names below describe data exchanged at the boundaries. The [MIDI compiler](MIDI-COMPILER.md), [Fizz annotation](FIZZ-ANNOTATION.md), and [data model](DATA-MODEL.md) supply wire fields and validation rules.

- [ ] **1.1 Fixture and Contracts**
  - [ ] **Fixture manifest.** Pin source video and MIDI SHA-256, playback asset identity, full media duration `105380 ms`, MIDI extent `9600 ms`, offset `0 ms`, one lane, `31` targets, and the challenge window `[0, 10000) ms`.
  - [ ] **Shared contracts.** Define typed IDs for asset, project, level, level version, challenge, run and account. Freeze fixture samples for the binding, `fizz-alpha-1` chart, challenge bootstrap, tap log, server result and claim. Bootstrap includes a version ID, chart hash, ruleset, authorized media access and window. Tap events use lane, sequence order and integer playback-media milliseconds.
  - [ ] **Golden cases.** Supply one valid sample per boundary and rejection cases for an unsupported chart version, malformed input and mismatched chart hash. Keep the large source assets outside git.
- [ ] **1.2 MIDI Compiler**
  - [ ] **MIDI parser.** Accept SMF 0/1 with PPQ. Emit source note IDs, track, channel, pitch, velocity, onset/end ticks, integer microseconds per quarter and exact meter data. Report unsupported timing division and malformed events.
  - [ ] **Time conversion.** Derive ticks to media time from the tempo map plus signed offset. Keep exact tick coordinates and reduce subdivision fractions before output rounding. ASU is `480` PPQ, `600000` µs per quarter, `4/4`, MIDI pitch `48`.
  - [ ] **Chart writer.** Map the ASU notes to lane `0`, preserve each target's source-note IDs, validate the full-video chart and emit canonical JSON plus SHA-256. The compiler's full media duration and the challenge's shorter play window are separate fields.
- [ ] **1.3 Playback and Scoring Core**
  - [ ] **Session state.** Accept only a validated chart, ruleset and play window. Receive ordered taps already mapped to the media clock. Emit a terminal result once at the window end. A retry starts a new session with an empty log.
  - [ ] **Pure scorer.** Apply `fizz-judge-1` to the timestamped log. Emit one judgement per target and a score summary without reading the UI clock or geometry. Commit a reference tap log with expected per-target judgements and totals for native, browser and server parity.
  - [ ] **Timing boundaries.** Test taps at window edges and exact judgement thresholds, duplicate or out-of-order input, and close targets. Freeze tie-breaking in the ruleset PRD before wiring the hosts.
- [ ] **1.4 Cloud Level API**
  - [ ] **Storage.** Own migrations for level-side records. Use the existing asset and identity foundations. Private R2 holds video/MIDI bytes. Neon holds the asset refs/hashes, linked project, compile provenance, level version, chart JSON and private challenge. Publish a new version for changed geometry and protect approved versions from updates.
  - [ ] **Operator reads.** Return level summary and detail, linked project, version/hash and challenge metadata. Use scoped operator authorization and short-lived media URLs for project assets.
  - [ ] **Guest bootstrap.** Resolve the private grant to one published version. Return its exact chart, ruleset and play window. Verify the grant before issuing media access. Test unapproved versions, missing or revoked access, and the ASU window round trip.
- [ ] **1.5 Run and Score Claim API**
  - [ ] **Run lifecycle.** Own migrations for guest sessions, attempts and claims. Start a run bound to the authorized challenge, exact version, chart hash, ruleset and play window. Complete it by validating the tap log and recomputing the result with Rust on the server.
  - [ ] **Sign-in continuation.** Carry a bounded claim reference through the existing auth flow. Claim with the signed-in account in one transaction. Preserve the original run ID and score. Enforce the existing email-verification rule.
  - [ ] **Repeat requests.** Same-log completion returns the stored result, conflicting completion is rejected, and claims allow one owner. Exercise concurrent claims, retry as a fresh attempt, and operator-only readout for guest vs. claimed runs.
- [ ] **1.6 Rust Cloud Levels Console**
  - [ ] **API client.** Use authenticated requests and typed response decoders for level list, detail, project, challenge and run data. Route authorization and missing-data errors into visible UI states.
  - [ ] **Shell and detail.** Make **Cloud Levels → ASU Girlfriend** the first path. Show project ID, version/hash, challenge status, and runs with score and guest/claimed owner. **Open DAW** hands off the linked project identity and selected version.
- [ ] **1.7 Rust DAW Inspector**
  - [ ] **Project loader.** Resolve the linked source assets and binding, verify hashes, then open the MIDI/video and compile the same project locally. Flag a chart-hash mismatch against the published version.
  - [ ] **Three read views.** Raw MIDI event table, basic staff notation derived from event timing, and Fizz tape from the compiler. Use one media-time playhead for scrub and preview. Selecting a tape target reveals the source note ID and tick.
- [ ] **1.8 Web Challenge Player**
  - [ ] **Browser adapter.** Load the pinned artifact into the Rust browser build and map tap timestamps to the media clock. Render one lane from the runtime output. Treat buffering or media discontinuity explicitly so judge time advances with playback.
  - [ ] **Run flow.** Guest start → playing → finalizing → server result. Stop at ten seconds. **Try again** opens a new run. **Sign in to save score** resumes the claim for the completed run. Show recoverable media and network errors on the same route.
  - [ ] **Phone witness.** Verify the input, playback, retry and claim path on a real phone. Record the chart hash and claimed run ID for the desktop trace in `1.8d`.

## Phase 1 integrations

- [ ] **1.1a Shared fixtures** · Requires `1.1` · Rust and API validators accept the same chart, bootstrap, and tap-log samples.
- [ ] **1.2a Desktop compiler adapter** · Requires `1.1a`, `1.2` · Desktop preview and local compile produce identical chart hashes.
- [ ] **1.3a Browser runtime build** · Requires `1.1a`, `1.3` · The browser build matches native per-target judgements and score.
- [ ] **1.3b Cloud scorer adapter** · Requires `1.1a`, `1.3` · The API execution environment reproduces the native reference score.
- [ ] **1.4a ASU seed and publish** · Requires `1.1a`, `1.2`, `1.4` · The real assets are addressable from the published revision and the fetched chart matches the local hash.
- [ ] **1.4b Private link bootstrap** · Requires `1.4a` · A valid grant resolves the pinned version, ruleset, media and window. Invalid access cannot start a run.
- [ ] **1.5a Guest run submission** · Requires `1.4b`, `1.3b`, `1.5` · The server binds the exact version at start and computes the score against the launch window.
- [ ] **1.5b Score claim** · Requires `1.5a` · Signing in attaches the original result to one account and keeps the version and score.
- [ ] **1.5c Operator run data** · Requires `1.5a`, `1.5b` · Authorized reads distinguish guests from claimed accounts and expose run and version IDs.
- [ ] **1.6a Cloud Levels API connection** · Requires `1.4a`, `1.6` · The Rust console loads ASU Girlfriend, its project, version and challenge.
- [ ] **1.6b Desktop run view** · Requires `1.5c`, `1.6a` · The Rust console shows the saved score and its owner after claim.
- [ ] **1.7a Open linked DAW project** · Requires `1.2a`, `1.6a`, `1.7` · Open DAW loads the real MIDI, video and binding. The preview hash matches the published version.
- [ ] **1.8a Play the live link** · Requires `1.3a`, `1.4b`, `1.8` · The web host plays the authorized clip and chart through the ten-second window.
- [ ] **1.8b Live results and retry** · Requires `1.5a`, `1.8a` · Results use the server score. Retry creates a fresh attempt on the same version.
- [ ] **1.8c Save from the result screen** · Requires `1.5b`, `1.8b` · The completed score is saved after sign-in.
- [ ] **1.8d Topology end-to-end check** · Requires `1.6b`, `1.7a`, `1.8c` · On a phone, open the link, play, retry and save. In Rust, trace the saved score through the user, run, level version and DAW to IJ’s MIDI.
