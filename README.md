# FizzRanked

FizzRanked V1 Alpha turns a pre-existing MIDI file and a matching video into a playable horizontal rhythm tape.

```text
video + MIDI
    -> deterministic MIDI compiler
    -> Fizz annotation
    -> editor preview
    -> horizontal play runtime
```

There is no media analysis, source separation, transient discovery, model training, or GPU runtime in Alpha. Those ideas are preserved as the **Beta automated-authoring research archive** and are not on the current implementation path.

## Live web

`apps/web` is the public marketing landing + early-access subscribe API for Vercel (`fizzranked.com`). Former web product UIs live under [`beta/web/`](beta/web/README.md).

```bash
pnpm install
pnpm --filter @fizzranked/web dev
```

## Bootstrap (cloud foundation)

Backend slice: `apps/api` + `packages/{db,auth,email}`.

```bash
pnpm systems:check
pnpm db:migrate
pnpm --filter @fizzranked/api dev
```

Live resource inventory: [docs/alpha/BOOTSTRAP.md](docs/alpha/BOOTSTRAP.md).

## Current package — V1 Alpha

Read these documents in order:

1. [Alpha index](docs/alpha/README.md) — scope, authority, and vocabulary.
2. [Platform MVP PRD](docs/alpha/PRD-PLATFORM-MVP.md) — Studio, Cloud Lab, Level Runtime, consumer frontend, cloud data, permissions, and launch flow.
3. [Accepted platform stack](docs/alpha/ADR-001-PLATFORM-STACK.md) — sealed Vercel, Neon, Better Auth, and private R2 decision.
4. [Cloudflare lockdown](docs/alpha/CLOUDFLARE-LOCKDOWN.md) — R2/Workers security primitives and spend lockdown.
5. [Data model](docs/alpha/DATA-MODEL.md) — complete theoretical Alpha table and transaction contract.
6. [Stack rationale](docs/alpha/STACK-OPTIONS.md) — evaluated alternatives; no longer an open selection.
7. [Theoretical cost model](docs/alpha/COST-MODEL.md) — 100-player concurrency and monthly play estimates.
8. [MIDI compiler](docs/alpha/MIDI-COMPILER.md) — deterministic MIDI-to-Fizz conversion.
9. [Fizz annotation](docs/alpha/FIZZ-ANNOTATION.md) — canonical level-geometry contract.
10. [ASU Alpha fixture](docs/alpha/fixtures/ASU-ALPHA-FIXTURE.md) — exact first video/MIDI evidence and full-video/finite-tape rule.

The Alpha package controls current product and engineering decisions.

## Archived package — Beta research

[Beta archive index](docs/beta/README.md) records the former audio-first engine, transient theory, separator experiments, play-warp research, and earlier product documents. Their files remain at their original paths so experiment provenance and internal links stay intact.

The archive is evidence, not an active backlog. Internal words such as “current,” “MVP,” or “controlling” describe the former Beta program and do not override the Alpha package.

## Repository areas

| Path | Status | Purpose |
|---|---|---|
| `apps/web` | active | Marketing landing + subscribe API (Vercel) |
| `apps/api`, `packages/*` | active | Cloud API / db / auth / email foundation |
| `beta/web/` | archived | Former Studio, Cloud Lab, runtime host, and player web pages |
| `docs/alpha/` | active | Platform MVP, compiler, contract, runtime, fixture, and build plan |
| `docs/beta/` | archived index | Map of the frozen Beta research corpus |
| `docs/prd/`, `docs/research/` | archived Beta | Former audio/transient specifications and research |
| `research/` | archived Beta | Frozen experimental code and results; not an Alpha dependency |
| `docs/legal/` | historical reference | Earlier legal research; revalidate before public distribution |
| `archive/discovery-2026-10-28/` | pre-Beta archive | Earlier discovery material and mockups |

`tmp/` and `output/` are build scratch and remain gitignored.
