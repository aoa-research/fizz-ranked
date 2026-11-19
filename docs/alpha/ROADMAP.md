# FizzRanked product roadmap

- **Status** `alpha-active` for phase order, MVP scope, and surface ownership
- **Updated** 19 November 2026

Phase 1 is the MVP. One Rust desktop app, one cloud level called **ASU Girlfriend**, one private challenge link, and one ten-second, single-lane run. A guest opens the link, taps the tape, sees a result, and can retry or sign in to save it.

## Phase map

```mermaid
flowchart TD
    topology["1. Topology"] --> pilot["2. Creator and Player Pilot"]
    pilot --> founders["3. Founding Membership"]
    founders --> tools["4. Creator Tools and Live Challenges"]
    tools --> ranked["5. Ranked and Native Play"]
    ranked --> seasons["6. Competitive Seasons"]
    topology -.-> interpretation["MP4-to-MIDI interpretation trials"]
    interpretation -.-> tools
    classDef mvp fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef later fill:#ede9fe,stroke:#7c3aed,color:#2e1065
    class topology mvp
    class pilot,founders,tools,ranked,seasons,interpretation later
```

Creator demand, repeat play, and founder funding guide the work after Topology. Interpretation trials can start once there is a local preview to inspect their outputs.

| Phase | What we build | Ready to move on when |
|---|---|---|
| **1. Topology** | Connect the Rust desktop console and DAW inspector, cloud API and storage, and browser runtime around the ASU fixture. | A guest can finish or retry the run, sign in to save it, and the operator can trace that score from Cloud Levels to its user, run, chart version, and source assets. |
| **2. Creator and Player Pilot** | Run a small drop with invited creators and core players. Use creator posts and Discord to learn what people retry, what timing feels wrong, and which features creators request. Add a basic version-specific leaderboard view. | Creators want another drop, players come back for another challenge, and feedback is specific enough to choose what to build next. |
| **3. Founding Membership** | Test the proposed $9.99/month founder tier with Discord perks, early level access, and invited creator participation. Use actual member demand and recurring revenue to choose which creation, challenge management, and pro ranking features to fund. | Founders pay and renew for an offer the team can support, and creator requests give the next phase a clear priority. |
| **4. Creator Tools and Live Challenges** | Expand the Rust editor down to detailed note and timing edits. Give invited creators control of their own drafts, link launches, schedules, version history, and custom challenges. Try curated Levels of the Month. Roll out assisted MP4-to-MIDI interpretation where it cuts time to an approved chart. | A creator can make, revise, and launch a second level without a code change. |
| **5. Ranked and Native Play** | Release a downloadable competitive client using the same chart and scorer contracts. Measure input and playback timing, add calibration and input-specific rankings, and trial site-wide pro ratings. Evaluate Elo once there is a well-defined competitive comparison. Steam is a possible distribution channel. | Native input timing is measured on supported setups, competitive results are reproducible, and there is enough repeat participation to sustain ranked play. |
| **6. Competitive Seasons** | Build 1v1, XP and progression, seasonal ladders, a potential season pass, and eventually championships around a sustainable release cadence. | Each feature earns its place through player demand, competitive integrity, and the revenue and operating capacity to run it. |

## Phase 1 — Topology

Use the [PRD registry](PRD-REGISTRY.md) for deliverable IDs, integration IDs, data contracts, and runtime prerequisites. Each PRD starts from its registry row.

Use two source assets from the [ASU fixture](fixtures/ASU-ALPHA-FIXTURE.md). The ASU video is 105.380 seconds. IJ’s MIDI covers the opening four bars, 9.600 seconds at 100 BPM, with 31 notes on one pitch. Keep the full source and chart available for inspection. The private challenge plays **0.000–10.000 seconds** of the video with one tape line and one tap action. The run reaches results at the end of that window. The API and scorer use the same fixed window, chart revision, and ruleset for every attempt on this link.

| Surface | Phase 1 skeleton |
|---|---|
| **Rust desktop → Cloud Levels → ASU Girlfriend** | Show the linked MIDI project, video and MIDI asset references, published chart version and hash, private link, recent runs and scores, and the account attached to each claimed run. Unclaimed attempts appear as guests. Open the DAW from the level. |
| **Rust desktop → DAW** | Open IJ’s MIDI. Scrub the video and a shared playhead across three simple views: raw MIDI notes and timing, classical staff notation derived from the MIDI, and the compiled Fizz tape. Selecting a target shows which source note produced it. |
| **Backend API** | Give the operator actions to inspect and manage the scoped ASU records through the API. Back the level, linked project, assets, published version, challenge, guest attempts, users, and score claims with real records in Neon and R2. One seeded fixture is enough to exercise the whole path. |
| **Private challenge link → web runtime** | Anyone with the link can play as a guest. Load the pinned chart into the shared Rust runtime, record taps, show a result at ten seconds, then offer **Try again** and **Sign in to save score**. Retrying creates a new attempt. Signing in claims the completed attempt. |

Topology is complete when you can take a saved ASU score in the Rust console and follow it back through the run, challenge link, frozen Fizz chart, and IJ’s MIDI. On the player side, the same loop must work from a phone with no account before the first tap.

## System boundaries

```mermaid
flowchart LR
    midi["Existing MIDI or DAW export"] --> desktop["Rust desktop console and DAW"]
    desktop <-->|"Drafts and publication"| api["Cloud API"]
    api <-->|"Levels, versions, runs"| neon[("Neon Postgres")]
    api -->|"Authorizes media access"| r2[("Private R2")]
    api -->|"Pinned chart and ruleset"| web["Web player with Rust runtime"]
    r2 -->|"Streams playback video"| web
    web -->|"Submits tap log"| api
    api -.->|"Same chart contract"| native["Future native game"]
```

| Module | Owns |
|---|---|
| **Rust desktop app** | The operator-facing cloud level list, linked MIDI project, raw event inspection, DAW preview, and publish actions. User, run, challenge, and leaderboard management are permissioned views over the API. Creators eventually use the same app with access scoped to their own levels. |
| **Rust compiler and runtime core** | The compiler turns MIDI plus binding into Fizz notation. The runtime consumes that artifact and applies the versioned scorer. Use the core natively for local preview and in the web player through a browser build such as WebAssembly. Browser and native hosts each supply their own media clock, input timestamps, and rendering. The server uses the same scoring rules to recompute submitted runs. |
| **Cloud API and storage** | Authorization, draft revisions, validation and publication, challenge routing, score claims, and leaderboards. Store source MIDI and video bytes in private R2. Store asset references and hashes, draft metadata, frozen chart JSON, and score records in Neon. The desktop and web clients go through the API for cloud state. |
| **MP4-to-MIDI interpretation** | Propose notes, voices, and rhythmic groupings for review. Put accepted musical events on the same Standard MIDI path as an existing Logic export. Preserve explicit nested tuplet structure in the authoring project or score asset. Include it as a versioned compile input if it affects the published tape. |

The canonical musical input is the original Standard MIDI File. The binding supplies the video, offset, and line mapping. The frozen Fizz chart is the canonical gameplay artifact. The same accepted inputs and compiler version should produce the same chart hash regardless of where the MIDI came from. The authoring preview should let creators trace a target back to the source notes that produced it. See the [MIDI compiler](MIDI-COMPILER.md), [Fizz annotation](FIZZ-ANNOTATION.md), and [data model](DATA-MODEL.md).

## Level interface after Topology

| Screen | What it shows and lets you do |
|---|---|
| **Cloud Levels** | See every level you can manage, the linked MIDI project, the current draft and published version, and the state of its live challenges. |
| **Level Detail** | Open the linked editor, inspect current and previous versions, see their challenges and scores, and start a draft from a selected version. |
| **MIDI Editor** | Inspect and edit draft notes down to track, channel, pitch, tick, and duration. Adjust the video offset and line assignments, then preview the resulting Fizz tape against the video. |
| **Versions and Challenges** | Preview the candidate chart, inspect validation and the version diff, publish a new immutable revision, and manage access and launch state. After Alpha, choose which approved versions a stable challenge link offers and which one is the default. |
| **Users and Leaderboards** | Look up a player and their claimed scores, inspect the version and ruleset behind a run, and manage standings for the selected challenge and version with operator permissions. |

A draft can change. Publishing freezes the MIDI and video references, binding, chart hash, annotation schema, compiler version, scorer version, and ruleset for that revision. Published versions are immutable from publication onward, including once they have scores. Editing a live level means opening a draft and publishing a new revision. Store each run against the exact revision and ruleset resolved at the start of play.

Alpha uses one challenge link pinned to one published version. A later stable link can list several explicitly enabled versions and offer an operator-selected default. A player chooses a version before starting a run. Changing the default affects future starts. Existing and in-progress runs keep their original version, and standings stay version-specific. The multi-version link policy requires a follow-up to the [data model](DATA-MODEL.md) before implementation.

## Accuracy checkpoints

- **Authored chart.** Use ASU to check the single-line tape, the four-bar alignment, and the trace from target to MIDI note. Use a later two-line passage with nested subdivisions to test the expanded editor.
- **Runtime parity.** Replay an identical chart and timestamped input log in the native harness, browser runtime, and server scorer. Compare per-target judgements and totals. Test tap-to-media alignment separately on real phones and, later, supported competitive desktop setups.
- **Interpretation.** Compare generated drafts against a few of IJ’s Logic transcriptions and test one fresh passage. Track missed and extra onsets, timing error, and the creator’s time to approve a publishable chart.

This roadmap sets product sequencing and surface ownership. The [platform PRD](PRD-PLATFORM-MVP.md), [build suite](MVP-BUILD-SUITE.md), and format and storage specifications retain their detailed contracts. Where older build instructions assume a web authoring or operator console, the Rust desktop surface here is the intended host. The API remains the cloud authority.
