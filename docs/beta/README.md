# Beta automated-authoring research archive

**Status:** `beta-archive`  
**Frozen:** 1 November 2026  
**Reason:** the former program attempted to derive playable tapes from arbitrary audio/video before the MIDI-driven game loop had been proved.

## Archive rule

Everything listed here is historical evidence for a possible future automated-authoring Beta. It is not part of the V1 Alpha runtime, build order, dependency graph, or acceptance gate.

The files remain at their original locations because the research documents, manifests, and experiment outputs are heavily cross-linked. This index is the archive boundary. Internal language such as “current,” “MVP,” “Phase 1,” or “controlling” is historical and subordinate to [the Alpha package](../alpha/README.md).

The archive must be changed only to:

- correct factual provenance;
- repair a broken archival link;
- add an experiment result explicitly labeled Beta;
- extract a generally useful contract into Alpha through a new, reviewed Alpha document.

It must not silently regain MVP scope.

## Former product and systems package

| Historical document | Former role |
|---|---|
| [../../THEORY_MVP_RESEARCH_SPEC.md](../../THEORY_MVP_RESEARCH_SPEC.md) | Broad product, platform, game, and AI discovery specification |
| [../GOALS.md](../GOALS.md) | Former build order |
| [../ONTOLOGY.md](../ONTOLOGY.md) | Former proof-stack ontology and goal registry |
| [../REPOS.md](../REPOS.md) | Former multi-repository plan |
| [../legal/README.md](../legal/README.md) | Historical legal-architecture notes |

## Former engine and algorithm proofs

| Historical document | Subject |
|---|---|
| [../prd/FIZZ-TRANSIENT-THEORY.md](../prd/FIZZ-TRANSIENT-THEORY.md) | Inferring grids and note contracts from observed transients |
| [../prd/FIZZRANKED-ENGINE.md](../prd/FIZZRANKED-ENGINE.md) | Semantic source separation and tape construction |
| [../prd/FIZZRANKED-ALGO.md](../prd/FIZZRANKED-ALGO.md) | Media warping and standardized play clocks |
| [../prd/BUILD-ENGINE-ALGO.md](../prd/BUILD-ENGINE-ALGO.md) | Former engine/algo construction program |
| [../prd/PRD-1-fizz-engine.md](../prd/PRD-1-fizz-engine.md) | MP4/audio-to-transient converter |
| [../prd/LAB-AUDITION.md](../prd/LAB-AUDITION.md) | Former audio inspection desk |

## Former archetype program

| Historical document | Subject |
|---|---|
| [../prd/ARCHETYPE-1.md](../prd/ARCHETYPE-1.md) | Initial transient fixture |
| [../prd/ARCHETYPE-2.md](../prd/ARCHETYPE-2.md) | First proof test and negative control |
| [../prd/ARCHETYPE-3.md](../prd/ARCHETYPE-3.md) | Calibration exhibit |
| [../prd/ARCHETYPE-3-BANDIT-WITNESS.md](../prd/ARCHETYPE-3-BANDIT-WITNESS.md) | BandIt separation witness and GPU path |

## Former research ledgers

| Historical document | Subject |
|---|---|
| [../research/MVP-SOLUTION.md](../research/MVP-SOLUTION.md) | Two-tape speech/music proposal |
| [../research/TAPE-1.md](../research/TAPE-1.md) | Detector haul |
| [../research/archive/CS-PROBLEM.md](../research/archive/CS-PROBLEM.md) | Consolidated CS gap ledger |
| [../research/prd-1-prior-art.md](../research/prd-1-prior-art.md) | Prior-art survey |

## Experimental implementation and results

The entire [`research/`](../../research/) tree is frozen Beta material, including:

- separation, speech, music, cut, and metric probes;
- detector haul results;
- the Archetype 3 BandIt worker, profiles, manifests, and scorecards;
- local smoke-test artifacts and Phase 1 measurements;
- vendored experimental inference code.

None of those packages is imported by, deployed with, or required to validate Alpha.

## What may return later

If the Alpha game loop is fun and the annotation contract proves stable, a later Beta may explore authoring assistance in increasing order of risk:

1. manual piano-roll editing;
2. DAW/MusicXML or additional symbolic imports;
3. deterministic authoring templates;
4. model-assisted annotation proposals;
5. raw-media automated authoring.

Any returning system produces candidate Fizz annotation. It does not become part of the live play runtime.
