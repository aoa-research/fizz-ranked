# FizzRanked documentation

## Active: V1 Alpha

The current product is a deterministic MIDI-to-game pipeline. Start with [alpha/README.md](alpha/README.md).

| Document | Owns |
|---|---|
| [alpha/ROADMAP.md](alpha/ROADMAP.md) | Visual product roadmap, MVP boundary, surface ownership, and expansion through competitive seasons |
| [alpha/PRD-REGISTRY.md](alpha/PRD-REGISTRY.md) | Numbered engineering primitives, implementation checklists, and integration dependencies |
| [alpha/PRD-PLATFORM-MVP.md](alpha/PRD-PLATFORM-MVP.md) | Controlling product, platform, permissions, deployment, and end-to-end launch PRD |
| [alpha/ADR-001-PLATFORM-STACK.md](alpha/ADR-001-PLATFORM-STACK.md) | Accepted Vercel, Neon, Better Auth, R2, Drizzle, and monorepo decision |
| [alpha/CLOUDFLARE-LOCKDOWN.md](alpha/CLOUDFLARE-LOCKDOWN.md) | R2/Workers security primitives, spend containment, account lockdown |
| [alpha/BOOTSTRAP.md](alpha/BOOTSTRAP.md) | Live Neon/R2/Email/Vercel/Better Auth bootstrap inventory |
| [alpha/UI-REDESIGN-PRIMITIVES.md](alpha/UI-REDESIGN-PRIMITIVES.md) | aoa.capital-aligned web UI tokens, brand, and composition |
| [alpha/DATA-MODEL.md](alpha/DATA-MODEL.md) | Complete theoretical Alpha database contract |
| [alpha/STACK-OPTIONS.md](alpha/STACK-OPTIONS.md) | Historical option evaluation and contingency rationale |
| [alpha/COST-MODEL.md](alpha/COST-MODEL.md) | Theoretical concurrency and monthly infrastructure cost |
| [alpha/MIDI-COMPILER.md](alpha/MIDI-COMPILER.md) | MIDI parsing, timing, lane mapping, and deterministic compilation |
| [alpha/FIZZ-ANNOTATION.md](alpha/FIZZ-ANNOTATION.md) | Editor-to-player data contract |
| [alpha/fixtures/ASU-ALPHA-FIXTURE.md](alpha/fixtures/ASU-ALPHA-FIXTURE.md) | First exact video/MIDI fixture |

The earlier local-only [MVP sketch](alpha/MVP-V1-ALPHA.md) and [implementation sketch](alpha/IMPLEMENTATION-PLAN.md) are historical records superseded by the platform PRD.

Only documents under `docs/alpha/` control current implementation.

## Archived: Beta automated-authoring research

[beta/README.md](beta/README.md) indexes the former audio-first program. The legacy files remain in place to preserve their links and experiment provenance, but they are frozen. They must not be treated as prerequisites for Alpha.

## Archived: Beta web product surfaces

[`beta/web/README.md`](../beta/web/README.md) indexes the former Next.js player/operator UIs (Studio, Cloud Lab, runtime host, sign-in/profile/runs). Live Vercel deploy is marketing-only via `apps/web`.

## Historical legal material

[legal/](legal/README.md) contains product-structure research from the prior program. It remains useful context but must be revalidated against the actual Alpha distribution model before a public release.

## Rule for future documents

Every new document must declare one of these statuses:

- `alpha-active` — controls the present build;
- `alpha-decision` — accepted architecture decision that remains controlling until superseded;
- `alpha-reference` — supporting rationale or analysis for an accepted Alpha decision;
- `alpha-proposal` — proposed change awaiting acceptance;
- `beta-archive` — historical automated-authoring research;
- `historical` — older discovery or legal context.

A document outside `docs/alpha/` cannot become controlling by calling itself current internally.
