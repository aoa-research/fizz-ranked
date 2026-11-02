# Ontology

> **Archive notice — 1 November 2026:** `beta-archive`. This ontology records the former inference and proof stack. The current Alpha vocabulary is in [alpha/README.md](alpha/README.md).

**Status:** `beta-archive`; former living registry  
**Date:** 30 October 2026  
**Controls:** names, layers, and goal status for the proof stack  
**Does not control:** product build order ([GOALS.md](GOALS.md)), legal architecture ([legal/](legal/README.md)), or the proofs themselves

Change a goal by editing its row. Do not delete a refused goal. Mark it `refused` and say why. When a status changes, add a line to the log at the bottom.

Proofs live elsewhere:

| Layer | Document |
|---|---|
| Engine | [prd/FIZZ-TRANSIENT-THEORY.md](prd/FIZZ-TRANSIENT-THEORY.md) |
| Play surface | [prd/FIZZRANKED-ALGO.md](prd/FIZZRANKED-ALGO.md) |
| Construction | [prd/BUILD-ENGINE-ALGO.md](prd/BUILD-ENGINE-ALGO.md) |
| Converter | [prd/PRD-1-fizz-engine.md](prd/PRD-1-fizz-engine.md) |
| Product and scoring | [../THEORY_MVP_RESEARCH_SPEC.md](../THEORY_MVP_RESEARCH_SPEC.md) |

Branding, distribution, and the public site are a later layer. They are named here so they are not smuggled into the proofs.

---

## What this stack is

A short clip becomes a playable edition only if each layer hands the next layer an immutable object.

```text
rights-clean media
  → offline compiler   evidence graph, typed tape or refusal, play map, edition
  → live runtime       edition + calibrated inputs → score, replay
```

The live runtime never re-runs source separation, transcription, or meter discovery. A hash of the media does not create semantic truth. The hash chain binds the recorded computation: media, pipeline, weights, evidence, human corrections, compiler policy, and verifier.

---

## Layers

| ID | Layer | Question it answers | Owns | Must not own |
|---|---|---|---|---|
| L0 | Rights | May this exact encode be analyzed, transformed, and published? | Media manifest, grant, case | Tempo, notes, scores |
| L1 | Offline compiler | What evidence was recorded, and which typed tape or refusal did the policy accept? | Evidence graph, `.fizz`, meter or `no_grid` | Live scoring, a claim that the media hash is the semantics |
| L2 | Algo | What is the smallest speed change that makes this difficulty accurate? | Play map per arrangement | A remix, a stream-specific warp, re-detection |
| L3 | Meta | Which relations are legal at this difficulty, and how tight is \(\varepsilon\)? | Depth cap, accuracy tolerance | A private attractor tempo |
| L4 | Live runtime | Did this player hit this immutable edition? | Scorer, calibration, replay | Re-detection, a new grid, separation, transcription |
| L5 | Edition | Which version is the competitive object? | Hash chain, authorship, permissions | A second unspoken timing |
| L6 | Surface | How does a person find, recognize, and pay for an edition? | Brand, catalog, account, cosmetics | The proofs |

L0 through L5 are the bridge. L6 waits until an edition can be named.

---

## Objects

| Object | Produced by | Identity | Contains | Must not contain |
|---|---|---|---|---|
| Canonical media | Encode | SHA-256, duration | The bytes being played | A chart |
| Grant | Rights review | Grant id | Basis, allowed operations, territory, expiry | Inferred permission |
| Evidence graph | L1 perception | Pipeline profile + media hash | Competing claims at the same `t`, with detector and confidence | A decision that one label wins |
| Tape | L1 compiler | Stream id inside `.fizz` | Resolved stamps, type, confidence, detector | Audio, frames, lyrics, unresolved HPSS labels treated as speech |
| Meter | L1 | Segment id | Owner, BPM caption, phase, continuity | A vote from a non-owning tape |
| Relation | L1 | Pair of tapes | `locked`, `p:q`, or `independent` | A compromise tempo |
| Engine contract | L1 | `fizz_id` + self hash | Address, residual, snap, raw time | A mutated stamp |
| Play map | L2 | Play-map id + self hash | Section tempos, warp knots, slope bounds, `c_i = W(t_i)` | A rewrite of `.fizz` |
| Meta | L3 | Meta id + version | How relations become hands, lanes, phrases, difficulties | A new BPM or warp |
| Arrangement | L3 | Arrangement id | \(\varepsilon\), \(\varphi^\*\), targets on that arrangement's play map | A second attractor tempo |
| Edition | L5 | Edition id | Media hash, evidence-graph hash, `.fizz` hash, compiler-policy version, verifier version, play-map hash, human correction set, meta version, arrangement version, ruleset | An unbound “latest model”, or a claim that re-running perception elsewhere is the same edition |
| Run | L4 | Replay id | Inputs on play time, calibration profile, score | CSS positions |

An edition is publishable when every row it cites still validates. A mismatch on any hash demotes it to preview.

---

## Roles

| Role | Decides | Does not decide |
|---|---|---|
| Rights owner | Whether this encode may be transformed | Whether the grid is true |
| Engine | Whether a meter is warranted | Whether it is fun |
| Algo | Whether a standard clock survives the warp budget | Which tape is the mechanic |
| Meta author | What a proved relation means in play | Detector thresholds, warp legality |
| Arranger | Which events are targets at which difficulty | A different video timing |
| Player | The performance | The targets |
| Operator | Permissions, notices, disable, restore | A silent retune of a ranked edition |

The meta author is the musical designer of the game language. The first body of that work is polyrhythm, jazz harmony, and readable difficulty. The substrate they receive is a lab, not a pile of spikes: owning tape, relations, anchors, refusals, and the attractor tempo. They set \(\varepsilon\) and the depth cap. The algo computes the smallest speed change that meets \(\varepsilon\).

---

## Status words

| Status | Means |
|---|---|
| `intuition` | Named, not yet specified |
| `specified` | A document says what would count as true |
| `fixture` | A file or clip exists that the claim can be run against |
| `proved` | The falsification tests for that goal passed |
| `shipped` | A player or author can use it without a researcher in the loop |
| `refused` | Tried and rejected. Keep the row. |
| `blocked` | Waiting on another goal id |

`specified` is not `proved`. Archetype 1 is a negative fixture: the unconstrained search is real, and it is not the caption to keep.

---

## Goals

### Bridge

These four are the conversion from research intuition into software. Economy work stays blocked until they have a status other than `intuition`.

| ID | Goal | Done when | Status | Depends on |
|---|---|---|---|---|
| G0 | One vocabulary | This file is the name list. Proof docs use the same object names. | `specified` | — |
| G1 | Observation | A human in the lab agrees the tapes, downbeats, and relation on a real clip. Engine can also return `no_grid`. | `specified` | Archetype 2 |
| G2 | Transformation | The same clip has a play map. Bars pin to one tempo. Refused anchors stay refused. A listener accepts the warp. | `specified` | G1 |
| G3 | Play | Two machines reproduce one score. The player can name the miss. Retry improves on the stable clock. | `intuition` | G2, runtime scorer |
| G4 | Meta | Three arrangements of one tape. Easy caps depth near 2:3 and may correct speed. Hard uses a larger \(\varepsilon\), a smaller \(\varphi^\*\), and deeper ratios. A player can tell them apart. | `intuition` | G2 |
| G5 | Edition | One clip yields one hash chain: media, `.fizz`, play map, meta, arrangement, replay. Changing any byte breaks ranked use. | `intuition` | G3, G4 |

The demonstration that moves the project is one clip through G1–G5, not a large corpus.

### Engine

| ID | Goal | Done when | Status |
|---|---|---|---|
| E0 | Schema 1.0 binds a file | Empty `.fizz` validates against the known `.mov` hash. | `fixture` |
| E1 | Negative pulse | Unconstrained search on that file is recorded: 594 onsets, 215.33 BPM, subdivision 8. | `fixture` |
| E2 | Honest tape | Bed-only meter, octave fold, coarsest subdivision, null grid allowed, raw stamps kept. | `specified` |
| E3 | Second tape | Vocal does not vote. Relation is `locked`, a named ratio, or `independent`. | `specified` |
| E4 | Contract fields | Rational, residual, and per-event strength round-trip. Schema 1.1. | `specified` |
| E5 | Gold set | Failure is attributed to detection, ownership, meter, subdivision, relation, or serialization. | `intuition` |
| E6 | Calibration | F1–F7 pass. `k = 8` cannot veto a coarser menu. HPSS harmonic is not labeled speech. Exhibit scorecard separates tactus failure from the retired coverage rule. | `fixture` |
| E7 | Performance tape | Every detector named in the corpus emits a probe on the test encode, or a refusal. The haul does not by itself choose a stack. Spec: [research/TAPE-1.md](research/TAPE-1.md). | `specified` |
| E8 | Two-tape MVP | Talking over background music compiles to a beat tape and a stressed-syllable tape, or a named refusal. Effects stay evidence. Spec: [research/MVP-SOLUTION.md](research/MVP-SOLUTION.md). | `specified` |
| E9 | BandIt witness | Synthetic bracket + ASU excerpt prove utility recovery before full two-tape compile. Spec: [prd/ARCHETYPE-3-BANDIT-WITNESS.md](prd/ARCHETYPE-3-BANDIT-WITNESS.md). Runtime: [research/frameworks/archetype-3/](../research/frameworks/archetype-3/). | `specified` |

### Algo

| ID | Goal | Done when | Status |
|---|---|---|---|
| A0 | Macro warp | Uneven bars pin to one \(b^\*\). Identity warp on those bars is rejected. | `specified` |
| A1 | Joint sections | Tempo and section cuts are chosen together. One tempo per bar loses to the section toll. | `specified` |
| A2 | Anchor path | Crossed or over-steep snaps are refused. Macro-only wins when no micro path scores above zero. | `specified` |
| A3 | Play-map file | Validator recomputes slopes, \(W(t_i)\), and \(W^{-1}(c_i)\). | `specified` |
| A4 | Heard proof | Rendered picture and audio stay inside the declared tolerance of the canonical map. | `intuition` |

### Meta

The meta author iterates these. Software does not invent them.

| ID | Goal | Done when | Status |
|---|---|---|---|
| M0 | Reading | A one-page legend maps relation, tape, and residual onto what the player sees. | `intuition` |
| M1 | Bed edition | Easy follows the owning pulse. Speed is corrected only until \(\varepsilon\) is met. | `blocked` on G2 |
| M2 | Ratio edition | Easy stops at a shallow ratio such as 2:3. Deeper ratios are harder arrangements, closer to the original audio. | `blocked` on G2 |
| M3 | Least correction | \(\varphi^\*\) is the minimum that meets \(\varepsilon\). A harder arrangement never receives more audio change than an easier one. | `specified` |
| M4 | Harmony | Pitch and chord labels from the engine become phrase roles, not a second clock. | `intuition` |
| M5 | Author handoff | The lab shows owner, relation, anchors, refusals, and the play clock without raw detector controls. | `intuition` |

### Edition and economy

These stay theoretical until G5 is `proved` on one rights-clean clip.

| ID | Goal | Done when | Status |
|---|---|---|---|
| C0 | Seed corpus | 3–5 editions, founder-owned or licensed, four arrangements each. Matches [GOALS.md](GOALS.md) goal 1. | `blocked` on G5 |
| C1 | Distinct metas | Two editions of one clip differ by meta, not by a hidden retune. Both remain rankable. | `blocked` on G4 |
| C2 | Replay trust | A stored run races on the same edition. No camera, no random pairing. | `blocked` on G3 |
| C3 | Account paid features | Pro and cosmetics bill the service. Removing one upload does not cancel the subscription. | `blocked` on L0 sequence in GOALS |
| C4 | Open upload | Public ingest. | `refused` until the eight legal steps in GOALS |

What an economy would eventually trade is authorship along the chain: media, observation, play clock, meta, arrangement, run. That is a theory. It is not a build goal.

### Surface

Named so it has a parking place.

| ID | Goal | Status |
|---|---|---|
| S0 | Public name, site, and visual language | `intuition` |
| S1 | Catalog of editions | `blocked` on C0 |
| S2 | Creator studio | `blocked` on G5 |

Discovery notes from 28 October live in `archive/discovery-2026-10-28/`. They are not current objects.

---

## Handoffs

What each layer promises the next one.

| From | To | Promise |
|---|---|---|
| L0 | L1 | This hash may be analyzed. Transform is a separate bit. |
| L1 | L2 | Stamps, downbeats, owner, relations, and an explicit refusal when no meter exists. |
| L2 | L3 | The attractor tempo, the section cuts, and a \(\varphi^\*\) for each \(\varepsilon\). |
| L3 | L4 | Targets on that arrangement's clock. No quieter second warp. |
| L4 | L5 | A score that replays from stored inputs and the edition hashes. |
| L5 | L6 | A stable id a catalog can point at. |

If a handoff promise is missing, the next layer does not start.

---

## Iteration rules

1. Add a goal with the next free id in its prefix. Do not renumber.
2. Status moves forward only when the "done when" cell is actually true.
3. A proof document may move a goal to `specified`. Only a fixture or a test moves it to `fixture` or `proved`.
4. Meta goals are written so a musician can accept or reject them without reading the optimizer.
5. Branding work does not close an engine or algo goal.
6. Legal refusals in [GOALS.md](GOALS.md) override anything this file finds exciting.

---

## Log

| Date | Change |
|---|---|
| 2026-10-30 | Opened the registry from the engine proof, the algo proof, and the edition theory. G1–G5 are the bridge. Economy goals are blocked on G5. |
| 2026-10-30 | Speed change is a per-arrangement accuracy correction. Harder arrangements use a larger \(\varepsilon\) and less audio modification. |
| 2026-10-30 | E6. Archetype 3 calibrates the failed Archetype 2 scoreboard. Pass is the synthetic suite, not a new BPM on the `.mov`. |
| 2026-10-30 | E6 synthetic suite is green (14 engine tests). Movie scorecard and ear check are still open. |
| 2026-10-30 | Exhibit `archetype-3.fizz` converted twice, byte-identical. Tactus diagnosis `meter`: E at k=1 is 86.75 ms versus 69.97 ms for the rescored 215.33 caption. Ear check still open. |
| 2026-10-30 | Exhibit reconverted. Beat residual 116.5 ms refuses the grid (`raw`, `no_grid_tactus_residual`). Scorecard E at k=1 is 87.48 ms versus Archetype 1 at its stored phase, 69.13 ms. Excess coverage stops the menu at k=2. Ear check still open. |
| 2026-10-30 | Construction program for the engine lanes and the algo lanes. Statuses unchanged. Stem separation is one engine lane. |
| 2026-10-31 | Offline compiler versus live runtime. Perception records an evidence graph. The compiler and verifier are deterministic given frozen evidence. A media hash is not semantic truth. |
| 2026-10-31 | E8. The ledger is archived. The MVP is two tapes for talking over music. Archetype 3’s rebuild is that spec. θ stays a grid-commitment limit. |
| 2026-10-31 | E9. BandIt witness spec + `research/frameworks/archetype-3/` infra: synthetic cassette, three-level bracket, local CPU smoke and CUDA canonical profiles. |
