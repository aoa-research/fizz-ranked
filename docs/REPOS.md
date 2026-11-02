# Repos

> **Archive notice — 1 November 2026:** `beta-archive`. This multi-repository plan describes the former audio/transient engine. It is not the V1 Alpha implementation plan. See [alpha/IMPLEMENTATION-PLAN.md](alpha/IMPLEMENTATION-PLAN.md).

FizzRanked is not one codebase. This directory is the product and spec repo.

| Directory | Git | Owns |
|-----------|-----|------|
| `~/Documents/fizz-ranked` | this repo | Spec, legal, PRDs, goals |
| `~/Documents/fizz-format` | own repo | `.fizz` JSON Schema, examples, validator contract |
| `~/Documents/fizz-engine` | own repo | Python CLI. MP4/audio → `.fizz` |
| `~/Documents/fizz-lab` | own repo | React inspection desk. Reads `.fizz` + media |

## Boundaries

- `fizz-engine` may depend on `fizz-format` (schema package or a vendored copy of the schema file).
- `fizz-lab` depends on the schema and on media files. It does not import Demucs, librosa, or Whisper.
- `fizz-lab` runs the engine as a CLI or a local job. Detection code stays in the engine.
- `fizz-ranked` does not vendor those trees. PRDs link to them.

## PRD-1 build order inside those repos

1. `fizz-format` — schema v1.0.0, binding fixture for the dummy `.mov`, time math.
2. `fizz-engine` — librosa onsets and one global pulse on that file.
3. `fizz-lab` — waveform, one lane, raw versus snapped.

Checklist: [prd/ARCHETYPE-1.md](prd/ARCHETYPE-1.md).

No game code in any of the three.
