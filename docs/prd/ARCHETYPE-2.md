# Archetype 2 — first proof test

> **Archive notice — 1 November 2026:** `beta-archive`. Former automated-authoring experiment; not part of [V1 Alpha](../alpha/README.md).

**Clip:** `/Users/gallagher/Downloads/v15044gf0000dbhbbt7og65nf0rvfm8g.mov`  
**Hash:** `54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2`  
**Duration:** 105380 ms  
**Theory:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md) §9  
**Negative control:** [ARCHETYPE-1](ARCHETYPE-1.md), `fizz-engine/out/run-a.fizz`

Archetype 2 is not a better BPM search. It is the correction named in the theory: one meter owner, tactus before subdivision, octave fold before the name, raw stamps kept, and the lab showing which hypothesis was accepted and which were rejected.

The correction passes only when the accepted caption is a simpler explanation, with comparable or better coverage and a lower residual on the events allowed to vote. A BPM inside 100–135 that was chosen because the prior rewarded that band is a failed proof. `no_grid` is a pass when no tape earns a meter.

## Negative control, current runtime

This is what the repos emit today. It is Proposition 1–3 in the theory, already run.

| Fact | Where |
|------|--------|
| Schema `1.0.0` only | `fizz-format/schema/fizz-1.0.0.schema.json` |
| One onset list, all written on `bed`, detector `librosa.onset` | `fizz-engine/src/fizz_engine/onsets.py`, `convert.py` |
| Joint search of BPM, subdivision, and phase | `pulse.py` `find_global_pulse` |
| Loss is a sum of `conf * \|error\|`, so density wins | `pulse.py` `_grid_cost` |
| Phase is 48 steps across the whole slot | `PHASE_STEPS = 48` |
| Subdivision menu includes `8`. Tuplet and out-of-band BPM are millisecond penalties | `SUBDIV_ALL`, `SUBDIV_PENALTY`, `BPM_PENALTY_PER_BPM` |
| File-level `snap_strength`. Mode is a CLI flag | `convert.py`, `cli.py --mode` |
| `pipeline_id` `archetype-1-librosa-onset`, `tempo_algo` `fizz.pulse.v1` | `convert.py` |
| Lab recomputes snap from the caption. It does not read a contract | `fizz-lab/src/time.ts`, `App.tsx` |

Recorded output, two runs identical: **594** events, BPM **215.33203125**, subdivision **8**, mode `raw`, `snap_strength` 0, hash and duration matched. That caption stays on disk. Do not retune `fizz.pulse.v1`.

## Where the three documents sit

| Obligation | Theory | PRD-1 today | Runtime today | This archetype |
|------------|--------|-------------|---------------|----------------|
| Identity | Hash and duration bind every address | §3 requires `content_hash` | Matches this `.mov` | Keep. Same hash, same duration |
| Preservation | `t_raw` is never rewritten | §3 stores `t_ms` only | `t_ms` is raw because snap is 0 | `t_ms` stays the observation in 1.1 |
| Identification | One owner, or `no_grid`. Mixed vote forbidden | §4 and §5 say bed owns, vocal is a relation | Every onset votes on `bed` | Percussive tape is the owner candidate. Harmonic tape does not vote |
| Parsimony | `k = 1`, then coarsest `k` by coverage. Octave aliases are one class. Extra segments pay a toll | §5 says this. §2 still calls it one symmetry snap. §6 still starts at Demucs | One cost over `(b, k, φ)`, including `k = 8` | Tests C and D. One segment. Test F is recorded `not_run` |
| Playability | `θ` is a fraction of the ~35 ms Exact window. Events outside it stay raw | §5 states `θ`. Schema cannot store per-event `s` | No event is committed | Test E. `θ = 12` ms, declared in the file |
| Reconstruction | Validator recovers `t_snap`, `t_raw`, and committed time | §3 defers the fields to this file | No rational, no residual, no per-event `s` | Schema 1.1 plus a validator that rejects a broken equality |
| Honest refusal | `no_grid`, `independent`, unsnapped | §5 allows a null grid | A grid always wins | Owner test and coverage test may return `no_grid` |
| Audit | Accepted and rejected hypotheses are in the file | §7 inspector has no hypothesis row | Lab toggle hides the search | `proof` object, drawn in the lab |

PRD-1 §2, §3, §5, §6, and §7 name this proof test as the current path. The Demucs stack in the research note is later. The converter that actually runs is still `fizz.pulse.v1`.

## What this clip is allowed to claim

HPSS isolating a bed is an unproved hypothesis (theory §7). Librosa on the mix cannot hear a singer. Demucs weights are research-only and are not this split.

The probe:

- Percussive onsets → stream `bed`, type `music_onset`, detector `librosa.hpss.percussive`. Owner candidate.
- Harmonic onsets → stream `vocal`, type `music_onset`, detector `librosa.hpss.harmonic`. Relation test only.
- Neither type is `speech_onset`. The stream id is a hypothesis about which tape may carry meter.

`edit` and `unclear` are empty. They never own meter. If the percussive tape fails the owner test, the harmonic tape may own. If neither clears it, the result is `no_grid`.

## Pass rule

Score both captions on the **owner event list only**. Do not score the 594 mixed stamps against the new bed.

A grid passes when all of these hold:

1. Owner is one stream. The other stream's events are absent from `E_meter`.
2. `E_meter` is the confidence-weighted mean absolute residual at `k = 1`. No millisecond penalty for BPM or for tuplets is inside that loss. `prior_in_loss` is false.
3. Octave aliases share that cost. The stored BPM is a name for the winning class. The 100–135 band is applied after the class wins, and only if the renamed residual still passes `θ`.
4. Subdivision is a second test. Accepted `k` is the coarsest candidate within the declared coverage toll of the best coverage, chosen from `{2, 4}`, then `{3, 6}`, then `{5, 7}`, else `no_grid`. `8` is not a candidate.
5. On the owner events, coverage is at least the coverage of the Archetype 1 caption `(215.33203125, k = 8, its phase)`, and the weighted mean `|residual|` is lower.
6. Every voting event with `snap_strength = 1` has `|residual| ≤ θ`. Events outside `θ` stay at `t_ms`.
7. The validator reconstructs each addressed event inside the declared tolerance.
8. Two converts are byte-identical.

`no_grid` passes when Test B or Test D refuses a meter. In that case there is no BPM to compare. The file must still show that the Archetype 1 caption was a forced grid, and the lab must show the refusal.

A pretty BPM with a worse voter residual, or a BPM that moved because of `BPM_PENALTY_PER_BPM`, fails.

## Declared profile

These numbers are pipeline constants, not theorems. Theory §7 is the list still waiting on a gold set. They are stored on `accuracy` so a retune is a diff.

| Knob | Value | Field |
|------|-------|--------|
| Snap budget `θ` | 12 ms | `snap_budget_ms` |
| Exact window `W`, cited only | 35 ms | not a search parameter |
| Coverage toll `Δ_k` | 0.04 | `coverage_margin` |
| Phase window | ±0.10 beat around the tracker | `phase_window_beats` |
| Name band | 100–135, after the grid class wins | `bpm_prior` |
| Voting floor | 0.20 confidence. Below it, an onset cannot move the grid. It may still be described | `vote_floor` |
| Time tolerance | 0.05 ms | `time_tolerance_ms` |
| Pipeline | `archetype-2-hpss-meter` | `generator.pipeline_id` |
| Algo | `fizz.meter.v2` | `accuracy.tempo_algo` |

`fizz_id` is UUIDv5 of `content_hash + pipeline_id`.

## Schema 1.1, the proof object

`1.0.0` stays the schema for the binding fixture and for `out/run-a.fizz`. `1.1.0` is the first file a validator can audit. No audio in either file.

Event, when a grid exists:

| Field | Meaning |
|-------|---------|
| `t_ms` | `t_raw`. Immutable |
| `residual_ms` | `t_raw - t_snap`, including events that refuse the slot |
| `snap_strength` | `s` for this event, `0` or `1` in this pass. Not the 1.0 file-level switch |
| `beat` | `{ "n": int, "k": int }` or null. Address `a = n/k`. `t_snap = origin_ms + (n/k) * (60000/bpm)` |

When `meter_owner` is `none`, events have no `beat`. `residual_ms` is `0`. `snap_strength` is `0`.

Non-owning stream:

| Field | Meaning |
|-------|---------|
| `relation` | `locked`, `polyrhythm`, or `independent` |
| `ratio` | `1:1`, `3:2`, `4:3`, `5:4`, or null |
| `k` | subdivision chosen for that tape when the relation is `locked` or `polyrhythm`. Null when `independent` |

`accuracy.mode` stays the PRD set `raw | musical | ultra`.

- `raw` — `no_grid`, or a grid that committed nothing. Every `s = 0`.
- `musical` — a grid exists and at least one event has `s = 1`. Refused events on the same file keep `s = 0`. That mix is Test E, not a fourth mode.
- `ultra` — legal in the schema, not emitted. The per-bar curve is out of this pass.

`accuracy.meter_owner` is `bed`, `vocal`, or `none`. `grid_subdiv` is the owner's `k`, or null when there is no meter. `tempo_map.segments` is empty only when `meter_owner` is `none`. One segment otherwise: `t0_ms: 0`, one BPM, meter `{beats: 4, beat_unit: 4}`. File-level `snap_strength` is absent from 1.1.

`proof` is required on 1.1:

- owner candidates and the one that was accepted, or `none`
- octave aliases considered, the chosen name, `prior_in_loss: false`
- every subdivision candidate with coverage, and which `k` won
- every ratio tested on the non-owning tape, and the classification
- `segment_test: "not_run"`
- `warnings` for a harmonic owner, a null grid, or a voter residual that lost to the Archetype 1 caption

Validator, in `fizz-format`, for every event that has a `beat`:

1. Derive `t_snap` from `tempo_map` and `n/k`.
2. Check `t_ms = t_snap + residual_ms` inside `time_tolerance_ms`.
3. Check committed time `t_ms - snap_strength * residual_ms` against that same reconstruction.
4. Reject the file when any equality fails.

## Tests this pass runs

Later tests do not repair an earlier failure.

**A. Observations.** Decode with ffmpeg. One PCM load. HPSS. Two peak picks, same constants as Archetype 1. Hash, duration, pipeline id. Two runs, identical tapes before the meter is even scored.

**B. Owner.** Periodic evidence on each candidate: events spanning more than one bar at the candidate tactus, and a tempogram or beat-tracker peak. `bed` wins when both pass. Harmonic may own only when the percussive tape fails. Otherwise `no_grid`.

**C. Tactus.** Owner events at or above `vote_floor` only. `k = 1`. Weighted mean absolute residual. Candidates from the tempogram and `librosa.beat.beat_track` on that owner's envelope, plus octave folds. Phase search stays inside ±0.10 beat of the tracker. No 48-step sweep.

**D. Subdivision.** Freeze BPM and phase. Coverage inside `θ`. Coarsest `k` within `Δ_k` of the best, in the menu order above, else `no_grid`.

**E. Commit.** `|residual| ≤ θ` may take `snap_strength = 1` and an address. Otherwise `snap_strength = 0` and the residual is still stored. High confidence does not force a snap.

**F. Not run.** No `edit_cut` detector, no second segment, no ultra curve. The file says so.

**G. Relation.** Non-owning tape only. Phase `ψ = beat_position mod 1` on the owner's cycle. Finite menu `1:1`, `3:2`, `4:3`, `5:4`. `1:1` above the coverage of `no_grid` by `Δ_k` is `locked`. A later ratio wins only by clearing `Δ_k` over `1:1`, stored as `polyrhythm`. Otherwise `independent`.

## Lab

Same desk. No detection. No import of the engine.

A 1.0 file still opens with the recomputed toggle, so `out/run-a.fizz` stays inspectable.

A 1.1 file:

- `bed` and `vocal` on one clock, detector strings visible
- header is the frozen BPM and owner `k`, or the text `no grid`
- marker at `t_ms` when `snap_strength` is 0, and at `t_ms - residual_ms` when it is 1
- inspector shows raw time, residual, `s`, address, owner, relation
- a proof panel lists the rejected octave names, the coverage of each `k`, and the ratio tests

The lab does not call `nearest_grid_ms` on a 1.1 file.

Scrub is the desk that already exists: one `currentTime` drives the video element and the wavesurfer cursor. Archetype 2 puts both tapes on that clock so a transient is visible while the picture moves. Clicking a marker seeks the video. The playhead lights the nearest event in each lane.

Heard ticks, lane volume, and the ding preset are [LAB-AUDITION.md](LAB-AUDITION.md). That page replaces the committed-marker draw for anything the ear is matching. The inspector still shows residual, `snap_strength`, and `beat`.

## Build stack

Taken from [prd-1-prior-art.md](../research/prd-1-prior-art.md). This pass calls libraries that are already the decision. It does not add a new detector, a new desk framework, or a chart generator.

Already installed. Do not add packages beyond these.

| Repo | Use | Do not add |
|------|-----|------------|
| `fizz-engine` | `ffmpeg` on PATH via existing `media.py`. `numpy`, `soundfile`, `librosa` (ISC), `jsonschema` | torch, Demucs, Silero, WhisperX, torchcrepe, Basic Pitch, BeatNet, madmom, aubio, Essentia, PySceneDetect, mir_eval |
| `fizz-format` | `jsonschema` (Draft 2020-12). `ajv` in the existing Node check | a second schema language, audio libraries |
| `fizz-lab` | Vite, React, TypeScript, `wavesurfer.js` v7 Regions + Timeline (BSD-3), already wired to a `<video>` | Waveform Playlist, TimeCues, Peaks.js, Sonic Visualiser, a piano roll |

Calls that are allowed, and the research row they come from:

| Step | Call | Research row |
|------|------|----------------|
| Demux | `decode_to_wav` / ffprobe in `fizz_engine/media.py` | ffmpeg. Do not write a demuxer |
| Split | `librosa.effects.hpss` on one mono PCM load | Not Demucs. Weights are research-only. HPSS is the unproved owner probe |
| Onset strength | `librosa.onset.onset_strength` on each HPSS component, then `librosa.util.peak_pick` with the constants already in `onsets.py` (`pre_max=3`, `post_max=3`, `pre_avg=3`, `post_avg=5`, `delta=0.07`, `wait=10`) | librosa onset strength. Do not run it on the mix |
| Phase | `librosa.beat.beat_track` on the **owner** onset envelope | Ellis 2007, as exposed by librosa. The tracker proposes phase. It does not become the caption |
| Tempo class | `librosa.feature.tempo(onset_envelope=..., aggregate=None)` plus `{t/2, t, 2t}` | Tempogram / cyclic tempogram. Octave fold is our code |
| Loss, coverage, relation, `t'` | `fizz_format.time` and new `meter.py` | The single λ objective in research §4 is prior art. Do not revive `BPM_PENALTY_PER_BPM` or `SUBDIV_PENALTY` |
| Validate | `jsonschema` Draft202012, and ajv on the same schema file | JAMS-shaped document, osu-style milliseconds. Not MIDI ticks, not StepMania beat index |
| Draw | Existing wavesurfer instance whose `media` is the video element | TimeCues is the interaction spec (rows under a waveform). We do not fork it |

Out of this build, still listed in the research note for later: Silero, WhisperX word starts as a syllable proxy, torchcrepe, Basic Pitch, PySceneDetect, allin1, mir_eval, Montreal Forced Aligner, BeatNetLite. `edit` and `unclear` streams stay empty arrays so the schema still has them.

Determinism: one PCM load, events sorted by `t_ms`, JSON written with `sort_keys=True` and stable separators. No new RNG. Two converts of the same file must be byte-identical. The `.mov` stays in Downloads. No repo stores those bytes. `out/` stays gitignored.

`fizz.pulse.v1` remains importable for `--pipeline archetype-1`. `meter.py` must not import `_grid_cost`.

## Order

### fizz-format

Schema file `schema/fizz-1.1.0.schema.json`, `$id` ending in that name, draft 2020-12, `additionalProperties: false` at every object. `fizz-1.0.0.schema.json` and `fixtures/v15044gf0000dbhbbt7og65nf0rvfm8g.fizz` stay valid under the 1.0 validator.

- [ ] Event adds `residual_ms` (number), `snap_strength` (number, 0 to 1), `beat` (`{n: integer ≥ 0, k: integer ≥ 1}` or null). `t_ms` remains required.
- [ ] Stream adds optional `relation` (`locked|polyrhythm|independent`), `ratio` (`1:1|3:2|4:3|5:4` or null), `k` (integer ≥ 1 or null).
- [ ] `accuracy` adds `snap_budget_ms`, `coverage_margin`, `phase_window_beats`, `vote_floor`, `time_tolerance_ms`, `meter_owner` (`bed|vocal|none`), `tempo_algo`. `mode` is `raw|musical|ultra`. `grid_subdiv` is an integer ≥ 1 or null. File-level `snap_strength` is not a 1.1 property.
- [ ] `tempo_map.segments` may be empty only when `meter_owner` is `none`.
- [ ] Required `proof`: `prior_in_loss` (const false), `segment_test` (const `not_run` for this pass), `octave` (`chosen_bpm` number or null, `aliases` array of numbers), `subdivisions` (array of `{k, coverage, chosen}`), `relations` (array of `{stream, relation, ratio, coverage}`), `owner_candidates` (array of `{stream, accepted}`), `warnings` (array of strings).
- [ ] `time.py`: `t_snap(origin_ms, bpm, n, k)`, `residual_ms(t_raw, t_snap)`, `committed_ms(t_raw, residual_ms, snap_strength)` = `t_raw - snap_strength * residual_ms`. No audio imports.
- [ ] `validate.py` takes the schema that matches `fizz_version`. For 1.1, after JSON Schema, check every event that has a `beat`: reconstructed `t_snap + residual_ms` matches `t_ms` within `time_tolerance_ms`. Reject on failure.
- [ ] Pytest: s=0 returns raw; s=1 returns the grid; broken residual fails the 1.1 check; 1.0 fixture still passes. `npm run check-fixture` runs ajv on the 1.0 fixture and a new 1.1 fixture.

### fizz-engine

`pulse.py` stays `fizz.pulse.v1`. `--pipeline archetype-1` rewrites the negative control. Default pipeline is `archetype-2`. `--mode` is removed. Mode is computed.

- [ ] `onsets.py`: one function returns two lists from one `librosa.load` and one `hpss`. Peak-pick each envelope with the existing constants. Detectors `librosa.hpss.percussive` and `librosa.hpss.harmonic`. Type `music_onset` on both. Keep `detect_music_onsets` for the archetype-1 path.
- [ ] `meter.py` implements Tests B–E and G. Voters are an argument. It does not import `_grid_cost`. Phase window is a handful of samples inside ±0.10 beat of `beat_track`, not 48 steps across the period. Weighted mean `sum(w*|r|)/sum(w)`. Octave class shares one cost; the stored BPM prefers the alias inside 100–135 only when that rename leaves the median voter `|residual|` at `k=1` ≤ 12 ms, otherwise keep the alias with the lower mean. Subdivision menu `{2,4}` then `{3,6}` then `{5,7}`. Coverage toll 0.04. Owner requires events spanning more than one bar. `bed` wins if both pass.
- [ ] `convert.py` writes 1.1 for archetype 2, validates with the 1.1 schema plus the reconstruction check, `pipeline_id=archetype-2-hpss-meter`, `tempo_algo=fizz.meter.v2`. `proof.segment_test` is `not_run`. JSON `sort_keys=True`.
- [ ] CLI `--pipeline {archetype-1,archetype-2}`, default `archetype-2`.
- [ ] Unit tests, no `.mov`: dense cluster loses to a sparse periodic tape under the weighted mean; 107.7 and 215.4 share a cost and the penalty constants are absent from `meter.py`; harmonic stamps do not change BPM while bed owns; empty coverage yields `meter_owner=none` and mode `raw`.
- [ ] Do not run the `.mov` inside the agent. The parent converts after review. Do not copy the movie. Do not commit.

### fizz-lab

Stay on the current wavesurfer desk. No new UI framework.

- [ ] `types/fizz.ts` accepts 1.0 and 1.1. 1.1 fields optional on the type so a 1.0 file still parses.
- [ ] Header: owner, BPM, `k`, or the text `no grid`. Relation of the other stream beside it.
- [ ] `MarkerLanes` draws `bed` and `vocal` whenever the stream exists. 1.1 position is `t_ms` when `snap_strength` is 0 and `t_ms - residual_ms` when it is 1. 1.0 keeps the old raw/snapped toggle. A 1.1 file has no toggle that recomputes a grid. Refused and committed markers look different.
- [ ] Clicking a marker seeks the video and the waveform. Scrubbing either one moves the other, which is already how `media` is passed to WaveSurfer. The event nearest the playhead in each lane is marked.
- [ ] Inspector: `t_ms`, `residual_ms`, `snap_strength`, `beat`, detector, owner, relation, ratio.
- [ ] Proof panel: aliases, subdivision rows with coverage, relation rows, warnings, `prior_in_loss`.
- [ ] `npm run build` succeeds. File inputs stay the way the `.mov` and the `.fizz` are opened. Do not copy the movie into this repo.

### fizz-ranked

- [ ] Check these boxes only from a `fizz.meter.v2` tape.
- [ ] No engine import. No copy of the `.mov`. No commit unless asked.

## Result

Tape: `fizz-engine/out/archetype-2.fizz`. Hash and duration match. Schema 1.1 validated on write. Scored on the 226 bed events at or above the vote floor.

| | Archetype 1 caption on those voters | Archetype 2 |
|--|-------------|-------------|
| Events | 594 mixed, written on `bed` | bed 586, vocal 604 |
| Owner | mixed, unlabeled | `bed` |
| BPM | 215.33203125 | 161.4990234375 |
| `k` | 8 | 6 |
| Voter residual | 7.51 ms | 14.54 ms |
| Voter coverage | 1.00 | 0.49 |
| Committed / refused | none (snap strength 0) | bed 271 / 315, vocal 266 / 338 |
| Relation | none | vocal `locked` `1:1` (coverage 0.45) |
| Proof | fail, by construction | **fail the pass rule** |

161.5 was kept because the in-band alias 80.7 did not clear the median residual test. The prior did not rename it. `k = 6` won because its coverage beat `{2, 4}` by more than 0.04. That is a real caption, and it is a worse explanation of these voters than the Archetype 1 grid: higher residual, lower coverage. The lab is for looking at that, not for calling it a pass.

## Still out

Gold labels and the falsification set in theory §8. Syllable alignment, Demucs, Silero, Whisper, torchcrepe, pitch cents, `edit_cut`, Test F, the ultra curve, `self_hash`, `mir_eval`. A harmonic lane that is obviously syllables is the note that the next stage is an aligner. Those onsets still do not vote.

The coverage comparison in pass rule item 5 is retired by [ARCHETYPE-3](ARCHETYPE-3.md). Do not retune this tape to satisfy it.
