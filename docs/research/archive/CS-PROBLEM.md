# FizzRanked: the full gap between ontology, proofs, research, and a shippable runtime

> **Archive notice — 1 November 2026:** `beta-archive`. This evidence ledger and every solution it names belong to the former automated-authoring program. Current work is [V1 Alpha](../../alpha/README.md).

**Status:** `beta-archive`; evidence ledger frozen 1 November 2026  
**Date:** 31 October 2026  
**Primary clip:** `v15044gf0000dbhbbt7og65nf0rvfm8g.mov`, 105380 ms, `sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2`  
**Purpose:** One place to read the entire problem: what the math already decided, what the haul measured, what the ontology claims, and what computer science must still invent before **tape → engine → algo** is real.

**Law (read for detail, not duplicated here):**

| Document | Role |
|---|---|
| [ONTOLOGY.md](../../ONTOLOGY.md) | Names, layers L0–L6, goal registry, status words |
| [FIZZ-TRANSIENT-THEORY.md](../../prd/FIZZ-TRANSIENT-THEORY.md) | Engine proof: vetoable grid on media time \(t\) |
| [FIZZRANKED-ALGO.md](../../prd/FIZZRANKED-ALGO.md) | Play surface: warp \(W\) on play time \(\tau\) |
| [BUILD-ENGINE-ALGO.md](../../prd/BUILD-ENGINE-ALGO.md) | EN-* and AL-* lanes, waves, pass rules |
| [TAPE-1.md](../TAPE-1.md) | Haul spec: every named detector, no chosen stack |
| [haul/LEDGER.md](../../../research/frameworks/haul/LEDGER.md) | Measured rows on the exhibit clip |
| [prd-1-prior-art.md](../prd-1-prior-art.md) | OSS corpus the haul drew from |

---

## Controlling architecture

A hash-addressed package cannot create semantic truth. A hash cannot say which transient is speech, music, an edit, or two generators at once. The hash chain is still the right audit tool. It answers a different question from efficacy.

| Question | What answers it |
|---|---|
| Efficacy | Did this compilation infer a musical structure a human will stand behind? |
| Determinism | Can we replay, audit, and score the exact inference that was accepted? |

FizzRanked is two systems:

```text
OFFLINE COMPILER
media → evidence → typed tapes → owner/grid or refusal → play map → edition

LIVE RUNTIME
edition + calibrated player inputs → judgements → score → replay
```

The live runtime never redoes source separation, transcription, or meter discovery.

`A : Media → Events` is too monolithic. It asks one function to detect, separate, classify, attribute, resolve superposition, and decide what counts as evidence. The contracts are:

```text
P : Media × PipelineProfile → EvidenceGraph
C : EvidenceGraph × CompilerPolicy → TypedTape | refusal
V : TypedTape × Gold/Rules → ProofReport
```

`P` may be probabilistic and hardware-sensitive. It records competing hypotheses.

`C` is deterministic. It resolves evidence into overlapping typed processes, or it refuses.

`V` is deterministic and frozen. It decides whether that tape earns an owner, a grid, a relation, and eventually ranked status.

```text
media bytes
   ↓
raw observations                 ← detector claims
   ↓
evidence graph                   ← competing and overlapping claims
   ↓
typed processes                  ← speech / sung / bed / edit / unclear
   ↓
owner selection                  ← exactly one, or none
   ↓
grid commitment                  ← proof-carrying grid, or no_grid
   ↓
play-time transformation         ← W, independently testable
   ↓
immutable edition
```

The hard problem is data association under superposition, not onset detection. The exhibit already showed why: separators leak, peak pickers fire on tiny residual energy, speech and music coexist, the loudest source need not own time, and a plausible BPM is not a coordinate system.

Claims at one instant are parallel hypotheses with provenance, not exclusive labels:

```text
At 31,842 ms:
  0.91 speech nucleus
  0.72 music-bed onset
  0.14 edit-cut
```

Code: `fizz_engine.contracts`. Unresolved labels such as HPSS `percussive` / `harmonic` refuse compilation (`generators_unresolved`) instead of becoming a typed tape. `fizz convert` remains the pinned perception prototype that writes calibration `.fizz` files. It is not this compiler and it is not the live runtime.

### What a hash may guarantee

Do not require “the same media hash always regenerates the same semantics.” That is false across hardware, model runtimes, precision modes, and library versions.

Hash the computation:

```text
media hash
pipeline graph hash
model-weight hashes
decoder/profile version
parameters and seed
backend + precision profile
canonicalization version
evidence-graph hash
human correction set
compiler-policy version
verifier version
```

The claim that is achievable:

> This edition was produced from this media using this recorded evidence and policy, and every downstream result can be reproduced from the frozen artifacts.

Inside a tightly pinned container, detector output may be byte-identical. Across CoreML, CUDA, Metal, ONNX, and differing floating-point kernels, require canonical integer timestamps, stable event ordering, quantized confidence at the contract boundary, and a semantic tolerance on detector reruns. From the deterministic compiler onward, require byte-identical results.

### Timing budget

The 12 ms snap budget and the ~35 ms Fizz window are not yet a full feasibility argument.

```text
total error =
  decode uncertainty
+ observation localization
+ attribution error
+ grid residual
+ warp approximation
+ audiovisual rendering drift
+ input/device error
+ calibration residual
```

Which terms are bounded, which are correlated, and which are only visible after the fact is still open. That decomposition is a gate on calling the snap budget sufficient.

### Three families, one interface

These compete. They all emit an `EvidenceGraph`. They all face the same `C` and `V`.

1. **Proof-carrying evidence compiler.** Specialized detectors, every observation kept with provenance, then a constraint solver or graphical model assembles typed processes. The meter verifier stays a hard veto. Best research baseline.
2. **Interactive compiler.** The machine asks only high-information questions: who owns the pulse, edit versus onset, whether two events are simultaneous, mark two downbeats. A few human corrections can beat an untrained model and leave a defensible edition. Likely the early creator tool.
3. **Learned superposition model.** A multimodal model emits overlapping point processes with calibrated uncertainty. SAM Audio, GPU training, and custom heads belong here, after the contract and the gold data exist.

### Scope before the next model bake-off

1. Specify the `EvidenceGraph` (started in `contracts.py`).
2. Specify the deterministic compiler and its refusal reasons (unresolved generators refuse).
3. Define the smallest human-gold format.
4. Decompose the total timing-error budget.
5. Build the play-map algorithm on handwritten `.fizz` fixtures.
6. Only then bake off HPSS, Demucs, SAM Audio, learned heads, or hybrids.

---

## How to read this

1. **Part I–II** — Why three “genius” problems run in parallel and where the ontology stops being code.  
2. **Part III–IV** — The math you are building toward (engine then algo), in compressed form with pointers.  
3. **Part V** — The **exact CS problem** the runtime must solve (not a model name).  
4. **Part VI** — Every construction lane and its honest status on 31 October 2026.  
5. **Part VII–VIII** — Research tools tried, blocked, and what the exhibit clip returned.  
6. **Part IX** — The **gap matrix**: what is `specified` vs `fixture` vs missing entirely.  
7. **Part X–XI** — Solution space and build order without pretending a library is the answer.  
8. **Part XII** — Proof and measurement debt (math that still needs fixtures or gold).

Branding, marketing, and topological creative funnel engineering are **out of scope** for this repo. They appear once so they are not smuggled into engine constants.

---

## Part I — Three problems at once

| # | Problem | Question it answers | Status in repo |
|---|---|---|---|
| 1 | Brand / funnel | Why would a person enter, trust, and pay? | Out of repo. Ontology L6 (`S0`–`S2`) is `intuition` or `blocked` |
| 2 | Math / protocol | What counts as a defensible grid, then a defensible play clock? | **Specified** in two proof docs. Meter **fixtures** on synthetics + one refusal on the exhibit. Algo **specified**, **zero runtime** |
| 3 | CS runtime | Two programs: an offline compiler (`P`, `C`, `V`) and a live runtime that only scores a frozen edition | Compiler contracts exist. Perception is still a pinned prototype. Live scorer does not exist |

The product sentence (from [GOALS.md](../../GOALS.md)): a short video becomes a **FizzRanked challenge** = lawful media + media-free EventMap + chart + ruleset + difficulties. The hash chain in ontology G5 is the economic object. None of that ships until L1 and L2 handoffs are real on at least one rights-clean clip (ontology G1–G2).

---

## Part II — Ontology and the status cliff

### Layer stack

```text
L0 Rights     → may this hash be analyzed / transformed?
L1 Engine     → .fizz on t (observations, owner, grid or no_grid)
L2 Algo       → play map on τ (one W per arrangement)
L3 Meta       → ε, depth, targets (musician)
L4 Runtime    → scorer on τ
L5 Edition    → hash chain
L6 Surface    → brand, catalog (later)
```

**Handoff that blocks everything downstream:** L1 → L2 must deliver *stamps, downbeats or explicit refusal, one owner, relations*. Today the exhibit delivers **refusal** (`meter_owner: none`, `no_grid_tactus_residual`) plus a rich but **untyped** observation cloud (HPSS). That is a valid L1 output for that clip. It is not G1 (“human agrees tapes, downbeats, relation on a **real** clip”).

### Status words (from ontology)

| Status | Meaning for builders |
|---|---|
| `intuition` | Named only |
| `specified` | Doc says what true looks like; **no passing fixture** |
| `fixture` | File or test exists; claim can be run |
| `proved` | Falsification tests passed |
| `shipped` | Usable without a researcher |
| `refused` | Tried and rejected (keep the row) |
| `blocked` | Waiting on another goal |

**The cliff:** Most bridge goals G1–G5 and algo A0–A3 are **`specified`**, not `fixture`. E2, E3, E5, E7 are **`specified`** while the converter still writes HPSS `music_onset` on both lanes. EN-SEP in BUILD is still **`intuition`** in prose even after umxl ran — because the pass cell is per-class gold + meter on a **music stem**, not “we ran a separator.”

### Bridge goals vs reality (31 Oct 2026)

| ID | Done when (ontology) | Actual |
|---|---|---|
| G0 | Vocabulary | `specified` — this file + ontology |
| G1 | Human agrees tapes, downbeats, relation on real clip; or `no_grid` | **Open.** Exhibit: `no_grid`. Ear check **empty**. No human gold on 30 events |
| G2 | Play map; bars pin; warp heard | **Blocked on G1.** No algo runtime |
| G3 | Reproducible score | `intuition` |
| G4 | Three arrangements | `intuition` |
| G5 | Full hash chain | `intuition` |

### Engine goals vs reality

| ID | Done when | Status | Actual |
|---|---|---|---|
| E0 | Schema binds hash | `fixture` | Yes |
| E1 | Negative pulse 215.33 / k=8 | `fixture` | `run-a.fizz` |
| E2 | Honest tape, bed-only meter | `specified` | Meter code exists; **front-end is not honest tape** |
| E3 | Vocal doesn’t vote; relation | `specified` | Schema can; exhibit relation `independent` with no grid |
| E4 | Contract fields 1.1 | `specified` | Partial in 1.2 scorecard |
| E5 | Gold set, one layer per miss | `intuition` | No 20–40 clips |
| E6 | F1–F7 synthetics | `fixture` | 15 pytest; exhibit scorecard calibrated |
| E7 | Every detector probe or refusal | `specified` | Local haul **partial**; cloud rows blocked |

### Algo goals vs reality

| ID | Done when | Status | Actual |
|---|---|---|---|
| A0–A3 | Macro, sections, anchors, play-map file | `specified` | **No code** |
| A4 | Heard render in tolerance | `intuition` | **No render path** |

---

## Part III — Engine math (compressed)

Full text: [FIZZ-TRANSIENT-THEORY.md](../../prd/FIZZ-TRANSIENT-THEORY.md).

### Claim

FizzEngine does **not** prove the clip is music. It proves:

> Given **immutable** transient observations on one media clock, accept the **simplest** musical coordinate system that explains **owner voters** within bounded error, or **reject every grid** and keep raw time.

The invention is the **veto layer** between detectors and a ranked contract — not onset detection or BPM search alone.

### Five obligations

1. **Identity** — one encode (hash).  
2. **Preservation** — grid never rewrites raw \(t\).  
3. **Identification** — only the **meter owner** stream chooses the bar.  
4. **Parsimony** — finer grids pay a coverage toll; segments pay a split toll.  
5. **Playability** — snap budget leaves room inside the scoring window.

Failure → raw `.fizz`, not a fake caption.

### Three clocks (engine side)

| Clock | Role |
|---|---|
| Media \(t\) | Canonical encode |
| Engine beat | Hypothesis: BPM, phase, subdivision on **owner** events |
| Play \(\tau\) | **Not engine** — algo owns \(W\) |

### Canonicalization tests A–G (what the runtime must feed)

| Test | Input needed from runtime `A` | Verifier `V` (meter) |
|---|---|---|
| **A** Observations | Point processes per generator, detector id | — |
| **B** Owner | Which process is periodic enough to own | Accept bed or `no_grid` |
| **C** Tactus | Owner voters only, \(k=1\), octave fold | BPM + phase or refuse |
| **D** Subdivision | Same voters, frozen BPM/phase | Coarsest \(k\) in menu with toll |
| **E** Commit | Per-event address, residual, snap strength | Reconstruction |
| **F** Segments | Piecewise tempo | `segment_test` (today: `not_run`) |
| **G** Relation | Non-owner tapes vs frozen grid | locked / ratio / independent |

### Frozen constants (not negotiable in research bake-offs)

| Constant | Value |
|---|---|
| Snap budget θ | 12 ms |
| Coverage margin | 0.04 |
| Subdivision menu | `{2,4}` then `{3,6}` then `{5,7}`; **not** 8 as chooser |
| Owner gate | Beat-to-nearest-voter residual ≤ **40 ms** |
| Prior band 100–135 | **Names** tactus class; **not** in loss |

### Propositions the theory already proved (architecture)

From theory §6 — these do **not** depend on librosa vs Demucs:

- Raw observations are canonical; tempo caption is inferred and replaceable.  
- One meter owner; speech does not move the bar by averaging.  
- Octave fold before naming BPM; phase free only at start and after `edit_cut`.  
- `no_grid`, `independent`, unsnapped events are **legal**.  
- Quantization consumes tolerance; store raw + residual + committed time.

### What remains **empirical** (theory §7)

These are hypotheses until gold + haul falsify them:

- Separation isolates a meter-owning bed on target clips.  
- Speech/sung typed with sufficient recall.  
- 12 ms snap survives detector + device jitter.  
- Ownership test separates periodic vocal from vocal locked to quieter bed.  
- Phase concentration separates lock vs 3:2 vs 4:3 vs 5:4 vs coincidence.  
- Piecewise segments enough for corpus (rubato may need warp anchors later).

**The exhibit clip is currently evidence against** “HPSS percussive = bed” and against “umxl drums = bed” under the **same** gate — not evidence that the gate is wrong.

### Falsification program (theory §8) — what gold must carry

Per clip, a human supplies: per-stream onset refs; owner or `no_grid`; tactus; phase; subdivision; segments; relation; events that stay unsnapped.

Pass requires: determinism, binding, **per-class** onset quality, owner agreement, grid agreement, parsimony, residual safety, reconstruction, relation agreement, **authoring utility** (chart without redrawing tape).

Adversarial list includes: bed + arrhythmic speech, speech-only, chant, 70/140 octave, triplet fill, true vs near 3:2, hard edit, jitter, tempo change, chipmunk stretch.

Every failure → **one layer**: detection, separation, ownership, meter, subdivision, segmentation, relation, serialization. “Bad BPM” is not a diagnosis.

### Negative control already in repo

Archetype 1 path:

```text
mixed onsets → global search → 215.332 BPM, subdiv 8 → neat grid, bad musical name
```

Theory vetoes **that class** of fit (Proposition 1–2). Archetype 3 exhibit path:

```text
HPSS bed voters → tactus search → beat residual 116.5 ms → no_grid (honest)
```

That is a **successful refusal**, not a missing engine.

---

## Part IV — Algo math (compressed)

Full text: [FIZZRANKED-ALGO.md](../../prd/FIZZRANKED-ALGO.md).

### Claim

> Given downbeats and immutable tapes, name **one standard tempo per section**. Change speed **only** as far as arrangement accuracy budget \(\varepsilon\) requires. **One** warp \(W\) on picture, audio, targets. Engine file unchanged. Judge on \(\tau\).

\(\varphi \in [0,1]\): 0 = original audio feel, 1 = metronome; \(\varphi^\*\) = **minimum** correction meeting \(\varepsilon\). Easy = tighter \(\varepsilon\), often **more** correction; hard = larger \(\varepsilon\), **less** audio change.

### Handoff from engine

| Engine gives | Algo needs |
|---|---|
| Downbeats \(d_m\) on \(t\) | Observed bar lengths \(b_m\) |
| Shipped meter + subdiv | Attractor \(b^\*\), sections |
| `no_grid` | **No play map** (Invariant I6) |
| Relations | Macro-only vs micro anchor rules |

**Critical:** Algo does **not** read samples. Wave 1 algo synthetics use **hand-written** `.fizz` with known downbeats — **parallel** to separation research.

### Core objects (algo)

- **Observed bars** — from engine downbeats, not equal ticks.  
- **Standard section** — one \(b^\*\), constant play-bar duration \(\Delta^\*\).  
- **Macro warp** — unique bar-affine \(W_0\); scale \(\alpha_m = b_m / b^\*\).  
- **Micro warp** — optional single monotone path; illegal to snap targets without warping video.  
- **Play map file** — knots, slopes, \(c_i = W(t_i)\), validator inverts.

Working hypothesis: \(\alpha \in [0.94, 1.06]\) — **ear lane AL-HEARD**, not proved.

### Algo tests A–H (all specified, none coded)

| Test | Claim |
|---|---|
| A | `no_grid` → no warp |
| B–C | Sections + \(b^\*\) joint selection |
| D | Macro warp pins downbeats |
| D4b | \(\varphi^\*\) monotonicity across arrangements |
| E–G | Anchor path, no crossed time |
| H | File round-trip \(W^{-1}(W(t)) = t\) |

---

## Part V — The contracts, against the exhibit

Parts III–IV are the law `C` and `V` must implement once a typed tape exists. Perception is `P`. There is no single function `A`.

### Delete these as requirements (Musk step 1)

| Deleted | Why (exhibit evidence) |
|---|---|
| This clip must ship a BPM | Refusal is legal |
| Drums = owner | umxl drums residual **178 ms**; HPSS bed **116.5 ms** |
| Ambient = separator leftover | umxl residual **0.5%** energy; not a room class |
| One onset → one source; louder wins | Vocal + music loud together **14%** of frames |
| One function `A` from media to events | Detection through proof in one letter |
| Same media hash regenerates semantics on every backend | False across CoreML, CUDA, Metal, ONNX |
| Pick SAM/Demucs/HPSS as “the runtime” | Each is one `P`. `C` and `V` stay put |
| Live play re-runs perception | The edition is frozen |
| Algo blocked on GPU / separator | Algo is pure on `.fizz` |
| Whisper text = MFA transcript | Aligner row refused `no_transcript` |
| One blended F-score | Forbidden by harness protocol |

### Keep

| Kept | Role |
|---|---|
| Hash of the recorded computation, not of perception-as-truth | Edition identity |
| Raw stamps, reconstruction | Theory I1–I2 |
| Byte-identical `C` and `V` given frozen evidence | `fizz_engine.contracts` |
| Owner or `no_grid`; speech off voter list | E2, theory I5–I6 |
| Frozen θ, margin, menu, 40 ms gate | Law for `V` |
| Superposition allowed | **New** — clip proved simultaneous generators |
| Thirty-event human count | Gold input; **empty** on exhibit |
| Per-class scoring | speech, sung, music, edit, mixed_unclear |

### What a resolved tape must be able to say

`compile_evidence` refuses HPSS `percussive` and `harmonic` labels. A resolved tape, when a later policy accepts one, still has to say:

1. Speech onsets (eventually vowel nuclei) land on a **speech** process, not on HPSS harmonic flux.  
2. A **bed** process exists **only if** the encode contains a periodic instrument/voice worth owning — else empty bed + `no_grid`.  
3. **Ambience** is explicit empty or low-energy process — **not** 606 librosa peaks on 0.5% residual.  
4. **Edit** comes from picture (or fused audiovisual) with phase-reset semantics.  
5. **Sung** is not conflated with speech or with basic-pitch on drums.

**`V` is half-built.** The meter clause runs on events someone already labeled as a bed. It does not yet attribute a miss to perception versus “no bed,” it does not type generators before voting, and it does not consume the ear check. The live runtime does not exist. It must not call `P`.

### What the clip requires the evidence graph to hold

| Phenomenon | Measurement |
|---|---|
| Superposition | Vocal + music both loud: **14%** frames |
| Vocal-dominant encode | **81%** energy in umxl vocal stem |
| Weak drum stem | **1%** energy; meter **worse** when isolated |
| Speech localization (weak signal) | Silero/Whisper on vocal layer vs drums |
| Sung not found | CREPE hysteresis: 5 runs; basic-pitch on all layers |
| Onset picker ≠ performance | ~550 events/layer including residual |
| Cuts are detector-dependent | 25 / 19 / 0 scene cuts |

---

## Part VI — Construction program (all lanes, honest status)

Full lane text: [BUILD-ENGINE-ALGO.md](../../prd/BUILD-ENGINE-ALGO.md).

### Engine lanes EN-*

| Lane | Theory | Pass (one line) | Status | Gap |
|---|---|---|---|---|
| EN-BIND | Obligation 1 | Hash mismatch fails validator | **fixture** | — |
| EN-RAW | I1–I3, Test E | Round-trip \(t\) | **specified** + partial tests | Full 1.1 contract in converter |
| EN-DET | Test A | Per-class P/R vs human | **probe only** | No gold |
| EN-SEP | §7 hyp 1 | Bed stem residual <40 ms **or** honest refuse | **intuition** | umxl ran; **no** pass cell; no music-only gold clip |
| EN-TYPE | §7 hyp 2 | Ear agrees type; speech not on voter list | **intuition** | Still `music_onset` in file |
| EN-OWN | Test B | Same owner as human or both none | **fixture** refuse on exhibit | No positive owner on real clip |
| EN-TAC | Test C | Octave-equivalent tactus | **fixture** synthetics + refuse exhibit | — |
| EN-SUB | Test D | Coarsest k with toll | **fixture** synthetics | — |
| EN-REL | Test G | locked / ratio / independent | **specified**; F7 synthetic | Exhibit: independent (no grid) |
| EN-SEG | Test F | Split only if toll paid | **`not_run`** | No segment DP in runtime |
| EN-CUT | I4 | Phase free after edit_cut | **not wired** | PySceneDetect probes only |
| EN-GOLD | §8 | 20–40 clips, one layer per miss | **intuition** | Ear check empty |
| EN-LAB | PRD §7 | Desk shows refuse + scorecard | **partial** | VerdictStrip; no gold marks |

### Algo lanes AL-*

| Lane | Status | Gap |
|---|---|---|
| AL-IN | **specified** | No code: must accept `no_grid` |
| AL-SECT | **specified** | No section+attractor optimizer |
| AL-MACRO | **specified** | No bar affine \(W_0\) |
| AL-PHI | **specified** | No \(\varphi^\*\) search |
| AL-ANCHOR | **specified** | No anchor DP |
| AL-FILE | **specified** | No play-map schema runtime |
| AL-HEARD | **intuition** | No ffmpeg/rubberband render proof |

### Waves (build order)

| Wave | Content | Blocker today |
|---|---|---|
| 0 | Synthetics, Archetype 1 negative, exhibit refusal | Standing |
| **1** | **All AL-* on handwritten `.fizz`** | **No algo repo/runtime** ← largest math-to-code gap |
| 1 parallel | EN-SEP on exhibit + music-only fixture | Music-only fixture missing; cloud rows open |
| 2 | EN-TYPE, REL, SEG, CUT | Needs stems + owner or typed events |
| 3 | EN-GOLD, lab marks | Human labels |
| 4 | AL-HEARD | Play map + render |

---

## Part VII — Research inventory

### Corpus (prior art)

From [prd-1-prior-art.md](../prd-1-prior-art.md): ffmpeg, librosa, Silero, faster-whisper/WhisperX, torchcrepe, basic-pitch, Demucs, PySceneDetect, mir_eval, MFA, BeatNet/madmom, allin1, etc. **Skip as product deps:** Essentia AGPL, aubio GPL, madmom NC weights, Open-Unmix NC weights (research OK).

### Framework venvs (local, 8 GB Mac)

| Stack | Path | Installed | Role |
|---|---|---|---|
| speech | `research/frameworks/speech/` | Silero, faster-whisper tiny | EN-TYPE draft |
| music | `research/frameworks/music/` | torchcrepe tiny, basic-pitch CoreML | pitch / notes |
| cuts-metrics | `research/frameworks/cuts-metrics/` | PySceneDetect, mir_eval | EN-CUT, scoring |
| separation | `research/frameworks/separation/` | pins only | SAM, AudioSep, Demucs notes |
| harness | `research/frameworks/harness/` | PROTOCOL, score.py, candidates.json | Probe envelope, hybrid_keeps |
| haul | `research/frameworks/haul/` | probes + stems + layers | Exhibit measurements |

### TAPE-1 haul rows (R01–R38)

Spec: [TAPE-1.md](../TAPE-1.md). **No stack chosen.** Rows are detectors × inputs; chains wait on parents.

**Local `ran` (mix):** R01–R08, R14–R15, R07 variants, plus layer rerun below.  
**Local `refused`:** R14 aubio install, R18 langdetect (text-only API).  
**Blocked:** R09–R13 GPU, R20–R27 cloud separators (rights C0, HF C1, GPU C2), R37–R38 no transcript/lyric.

### Open-Unmix layer rerun (added after ledger v1)

| Artifact | Location |
|---|---|
| Stems vocals/drums/bass/other/residual/music | `research/frameworks/haul/stems/` |
| Per-layer probes | `research/frameworks/haul/layers/` |
| Overlap stats | `layers/overlap-absolute.json`, `stems/separation.json` |

---

## Part VIII — Exhibit clip encyclopedia

All numbers from [LEDGER.md](../../../research/frameworks/haul/LEDGER.md) unless noted.

### Files (do not overwrite)

| File | Role | Hash / note |
|---|---|---|
| `fizz-engine/out/run-a.fizz` | Archetype 1 negative | 594 bed events, 215.332 BPM, k=8 |
| `fizz-engine/out/archetype-2.fizz` | Failed HPSS exhibit | `98819cf52caa…` |
| `fizz-engine/out/archetype-3.fizz` | Calibration exhibit | `6b8e64f47d17…`, owner none, residual 116.5 ms |

### Mix-level probes

| Row | Result |
|---|---|
| R01 librosa onset | 594 events |
| R02 HPSS | 586 + 604 events |
| R03 Silero | 26 regions, ~74 s voiced |
| R04 whisper tiny | 226 words (draft) |
| R05 CREPE | whole-file voiced if ungated; 2 blips @30s gated |
| R06 basic-pitch | 85 notes on mix |
| R07 cuts | 25 / 19 / 0 by detector |
| R08 meter HPSS bed | residual **116.55 ms**, E_k1 **87.48 ms**, **refused** |
| R15 Essentia | 387 onsets; tempo **135.6** (not meter) |

### Layer table (umxl)

| Layer | Onsets | Silero | Whisper | basic-pitch | Meter residual |
|---|---|---|---|---|---|
| vocals | 537 | 72.3 s | 217 words | 77 | 121.3 ms |
| drums | 576 | 0 | loop garbage | 80 | **178.2 ms** |
| bass | 570 | 0.7 s | — | 98 | — |
| other | 595 | 0.4 s | 2 words | 149 | — |
| residual | 606 | 1.2 s | garbage | — | — |
| music sum | 591 | 0.8 s | — | — | **175.2 ms** |

**Interpretation for `A` design:** Pre-separation + peak-pick is **not** tape. It is **flux on whatever waveform you hand it**, including 0.5% residual. Separation without **typing** and without **density-aware detection** does not produce engine-ready events.

---

## Part IX — Gap matrix (the massive middle)

Legend: ✅ fixture/proved fragment | 📄 specified only | 🔬 research partial | ❌ missing

| Need | Ontology | Theory | PRD/build | Code | Research | Blocker |
|---|---|---|---|---|---|---|
| Vocabulary G0 | ✅ | ✅ | ✅ | partial | — | — |
| Honest multi-stream tape G1/E2 | 📄 | ✅ | ✅ | ❌ HPSS only | 🔬 speech on vocal layer | **No `A`**, no gold |
| Meter veto | 📄 | ✅ | ✅ | ✅ synthetics + refuse | ✅ residuals measured | Need bed **process**, not flux |
| Typing speech/sung/edit | 📄 | §7 | EN-TYPE | ❌ | 🔬 | MFA, lyric, class gold |
| Separation → bed | 📄 | §7 | EN-SEP | ❌ | 🔬 umxl failed meter | SAM/Demucs TBD; may refuse |
| Relation / 3:2 | 📄 | Test G | EN-REL | partial | ❌ on exhibit | Needs grid first |
| Segments | 📄 | Test F | EN-SEG | `not_run` | ❌ | Segment DP |
| Gold 20–40 clips E5 | 📄 | §8 | EN-GOLD | ❌ | 1 clip partial | **Human labor** |
| Ear 30 events | 📄 | exhibit | EN-GOLD | empty | ❌ | **Person** |
| Play map G2/A0–A3 | 📄 | ✅ | ✅ | **❌ entire algo** | — | **Wave 1** |
| Heard warp A4 | 📄 | ✅ | AL-HEARD | ❌ | — | Render + AB |
| Rights L0 | 📄 | — | GOALS | ❌ | — | Legal sequence |
| Brand L6 | intuition | — | — | — | — | Out of scope |

**The gap in one sentence:** Ontology and proofs describe a full path from encode to edition. The repo has a meter, calibration refusals, and a tool haul. It does not yet have a perception layer that emits a real evidence graph from the movie, a gold verifier, or an algo warp. G1 and G2 are not testable on a real clip. The contract that refuses unresolved HPSS labels is in `fizz_engine.contracts`.

---

## Part X — Three families, one interface

The families in the controlling architecture section are the ones that compete. Older MIR shapes (partition-then-detect, detect-then-assign) are instances of family 1 or 3, not separate products.

| Family | What `P` is allowed to do | Status |
|---|---|---|
| Proof-carrying evidence compiler | Specialized detectors, every claim kept, then `C` assembles or refuses | Research baseline. HPSS and umxl are failed or unfinished instances of `P` |
| Interactive compiler | Same evidence graph, plus a small human correction set | Not built. Likely the early creator tool |
| Learned superposition model | One model emits overlapping processes with calibrated uncertainty | After the contract and the gold data. SAM and custom heads live here |

umxl plus peak-pick failed as a bed: drum residual 178 ms, and ~550 onsets on a 0.5% residual. That does not retire family 1. It retires that instance.

### Verifier pieces

| Piece | Exists? |
|---|---|
| Frozen meter | ✅ `fizz_engine.meter` |
| Scorecard / diagnosis | ✅ archetype 3 |
| Per-class mir_eval | ✅ harness `score.py` |
| Layer tag on miss | 📄 BUILD only |
| Proof checker (monotonicity \(\varphi^\*\), etc.) | ❌ proposed, deprioritized |

---

## Part XI — Order of work before engine + algo are “built”

Per BUILD §5 and ontology handoffs:

1. Finish the `EvidenceGraph` and the refusal policy (started in `fizz_engine.contracts`).
2. Write the smallest human-gold format and the timing-error budget.
3. **Wave 1 algo** on handwritten `.fizz` with known downbeats. Independent of `P`.
4. Only then bake off HPSS, Demucs, SAM Audio, learned heads, or hybrids, all into the same evidence graph.
5. Human gold on the exhibit (thirty events) and one music-only clip.
6. Integrate typing before owner selection so unresolved labels never vote.
7. Wave 3 gold set, then AL-HEARD, then G1 on one rights-clean clip.

**Do last:** search models until the residual falls under 40 ms. **Do not** retune θ, the coverage margin, the subdivision menu, or the 40 ms gate.

---

## Part XII — Proof and measurement still open (math debt)

Even with a finished `P`, these proof artifacts are still open:

| Item | Layer |
|---|---|
| Detector uncertainty vs Exact window (~35 ms gameplay) | Product + EN-DET |
| Permutation / confidence test for excess coverage | EN-SUB theory |
| Dimensionless beat-error owner gate narrative | EN-OWN docs |
| Test F tempo-segment DP | EN-SEG |
| Circular-stats relation test | EN-REL |
| Joint section + attractor optimizer | AL-SECT |
| Closed-form \(\varphi^\*\) monotonicity proof | AL-PHI |
| Anchor-path DP correctness | AL-ANCHOR |
| Integer/rational play-map validator | AL-FILE |
| Total error budget engine + warp + render + device | AL-HEARD + product |
| A/B heard stretch \(\alpha \in [0.94,1.06]\) | AL-HEARD |

None of these replace **`A`**. They assume tape exists.

---

## Appendix A — Frozen meter constants

See BUILD §1 and harness `candidates.json`: θ=12 ms, margin=0.04, menu `{2,4}/{3,6}/{5,7}`, owner gate 40 ms, vote floor 0.2, phase window 0.1 beat, prior band 100–135 name-only.

---

## Appendix B — Probe envelope (research)

From [PROTOCOL.md](../../../research/frameworks/harness/PROTOCOL.md):

```json
{
  "candidate_id": "…",
  "row_id": "…",
  "media_hash": "sha256:…",
  "pipeline_profile": "tape-1-local",
  "seed": 0,
  "refused": false,
  "reason": "",
  "events": []
}
```

Event: `t_ms`, `t1_ms`, `kind`, `conf`, `detector`, `stem` (+ optional `layer`, `text`, `midi`).

Hybrid rule: stage *i* keeps challenger only if **strict** F improvement on **its class** (`hybrid_keeps`).

---

## Appendix C — Key paths

| Path | Content |
|---|---|
| `docs/research/archive/CS-PROBLEM.md` | This archived ledger |
| `docs/research/MVP-SOLUTION.md` | Controlling solution |
| `research/frameworks/haul/LEDGER.md` | Row status + layer table |
| `research/frameworks/haul/*.json` | Mix probes |
| `research/frameworks/haul/layers/*.json` | Per-layer probes |
| `research/frameworks/haul/stems/*.wav` | umxl stems (gitignored) |
| `fizz-engine/out/archetype-3.fizz` | Calibration exhibit |
| `canvases/cs-problem.canvas.tsx` | Visual summary |

---

## Appendix D — One paragraph for a software architect

You are not building one function from media to truth. Perception `P` records an evidence graph of overlapping claims. Compiler `C` is deterministic and may refuse. Verifier `V` is frozen and decides owner, grid, and relation. The live runtime scores a frozen edition and does not perceive again. A media hash does not recreate semantics; the edition hashes the recorded computation. The meter already refuses this clip. HPSS and Open-Unmix are perception trials, and unresolved HPSS labels now refuse compilation in `fizz_engine.contracts`. Speech localizes somewhat to a vocal stem and still does not yield a grid. The next code that proves the math is the play map on a handwritten `.fizz`, not another separator.

---

*End of document.*
