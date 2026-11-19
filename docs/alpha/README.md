# V1 Alpha documentation

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Controls:** the current FizzRanked MVP

## Alpha in one sentence

Phase 1, **Topology**, connects the Rust desktop app and cloud API around **ASU Girlfriend**. One private link lets a guest play a ten-second, single-line run in the browser, then retry or optionally sign in to save the score.

Start with the [visual product roadmap](ROADMAP.md) for phase order, the MVP boundary, and ownership across desktop, web, and cloud. The roadmap takes precedence for surface placement and sequencing where earlier documents differ.

Use the [PRD registry](PRD-REGISTRY.md) to scope and order implementation PRDs. Its numbered primitives and lettered integrations supersede the older build-suite track assignments for Topology.

## Authority

Read in this order:

1. [Platform MVP PRD](PRD-PLATFORM-MVP.md) — the four surfaces, cloud control plane, roles, level lifecycle, runtime, deployment, and product acceptance.
1a. [MVP build suite](MVP-BUILD-SUITE.md) — sequencing, working locks, file ownership, and the Composer 2.5 parallel tracks. It does not override the PRD, data model, or annotation contract.
2. [Accepted platform stack](ADR-001-PLATFORM-STACK.md) — sealed Vercel, Neon, Better Auth, and private R2 decision.
3. [Cloudflare lockdown](CLOUDFLARE-LOCKDOWN.md) — R2/Workers security primitives, spend caps, and account lockdown checklist.
3a. [Bootstrap inventory](BOOTSTRAP.md) — live Neon/R2/Email/Vercel/Better Auth resource status.
4. [Data model](DATA-MODEL.md) — all Alpha tables, invariants, transactions, indexes, and deliberate omissions.
5. [Stack rationale](STACK-OPTIONS.md) — evaluated alternatives and contingency reasoning; provider selection is closed.
6. [Theoretical cost model](COST-MODEL.md) — 100-player burst and monthly play-volume estimates.
7. [MIDI compiler](MIDI-COMPILER.md) — how source MIDI becomes normalized musical time.
8. [Fizz annotation](FIZZ-ANNOTATION.md) — the immutable level geometry consumed by the runtime.
9. [ASU fixture](fixtures/ASU-ALPHA-FIXTURE.md) — exact first source files and the finite-MIDI/full-video rule they expose.

If these documents disagree, the more specific document controls its own layer. Product and cloud scope live in the platform PRD; the build suite owns sequencing and which track may edit which files; the ADR owns provider selection; the data model owns tables and transactions; compilation math lives in the compiler spec; serialized fields live in the annotation contract.

## Vocabulary

| Term | Meaning in Alpha |
|---|---|
| Studio project | Mutable authoring workspace for one video, MIDI source, mapping, and synchronization |
| Level | Stable Cloud Lab object with permissions, visibility, and launch history |
| Level version | Immutable canonical geometry, assets, ruleset, and hashes used by a run |
| MIDI source | The pre-existing Standard MIDI File supplied by the author |
| Musical timeline | PPQ, tempo events, time-signature events, bars, beats, and note events derived from MIDI |
| Lane | One visible and playable horizontal rail; Alpha supports one to five |
| Mapping | The explicit rule assigning MIDI tracks/channels or pitch filters to lanes |
| Fizz annotation | Immutable, media-free JSON consumed by the player |
| Compile revision | One deterministic result from source hashes, mapping, sync, rules, and compiler version |
| Level Runtime | Deterministic video clock, horizontal tape, input log, and shared scorer |
| Challenge | Permissioned launch of one immutable level version |
| Run | Raw input log plus server-recomputed result bound to one version and ruleset |
| Beta | Archived research into creating annotation from raw audio/video automatically |

## Architectural boundary

```text
Cloud Lab creates level
        |
FR Studio authors full video + MIDI mapping
        |
authoritative compiler freezes LevelVersion
        |
Cloud Lab reviews and launches private Challenge
        |
FizzRanked FE obtains permissioned runtime bootstrap
        |
Level Runtime plays and records input
        |
Cloud API re-scores and optionally binds run to account
```

The Level Runtime never parses MIDI. It never detects beats, separates audio, runs ASR, or invents notes. It consumes one frozen level version. The consumer frontend may change cosmetics and surrounding presentation, but it cannot change canonical note times or scoring rules.

Future authoring sources may include a piano-roll editor, DAW export, human annotation, or automated media analysis. They must emit the same annotation boundary; none is required to prove Alpha.

## Current decisions

- MIDI is supplied, not inferred.
- MIDI is the canonical musical base unit: Studio preserves its PPQ, tempo, meter, ticks, notes, durations, and velocities exactly.
- BPM, bars, beats, and subdivision fractions are deterministic views of MIDI data, not Fizz presets or audio estimates.
- The full playback video defines level duration.
- A shorter MIDI is valid: its final tempo and meter continue while its note tape becomes empty.
- Alpha applies a constant MIDI offset, zero for the ASU fixture. It does not stretch or warp either source.
- The compiler preserves musical coordinates and also emits media-clock milliseconds.
- Lane mapping is visible and editable, not an opaque automatic decision.
- FR Studio is a narrow MIDI mapping and synchronization tool, not a DAW.
- Cloud Lab is the only surface that creates, reviews, launches, retires, or grants access to levels.
- The Level Runtime is a shared package plus stripped hosted surface; “iframe” is an optional wrapper, not its identity.
- The FizzRanked frontend owns consumer navigation and cosmetics, not level truth.
- A guest may play a private invite and creates an account only to claim/save the score.
- The server recomputes scores from raw inputs with the same versioned scorer; this is reproducibility, not full anti-cheat.
- Public launch is represented but disabled in MVP. Private challenges only.
- A TypeScript monorepo with independently deployable surfaces and shared contracts is the intended shape.
- Vercel applications/functions, Neon Postgres, Better Auth, and private Cloudflare R2 are the accepted Alpha stack.
- Studio and Cloud Lab are private backend tools for one to three trusted operators; creator SaaS tenancy is not Alpha scope.
- No GPU service or automated media analysis exists in Alpha.

## Archive

The former program is indexed at [../beta/README.md](../beta/README.md). It may inform a later automated-authoring Beta after the MIDI game loop is proved.
