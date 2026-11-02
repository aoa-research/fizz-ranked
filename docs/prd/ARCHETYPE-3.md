# Archetype 3 — calibration

> **Archive notice — 1 November 2026:** `beta-archive`. Former automated-authoring experiment; not part of [V1 Alpha](../alpha/README.md).

**Clip, exhibit only:** `/Users/gallagher/Downloads/v15044gf0000dbhbbt7og65nf0rvfm8g.mov`  
**Hash:** `54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2`  
**Duration:** 105380 ms  
**Theory:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md) §9  
**Failed exhibit:** [ARCHETYPE-2](ARCHETYPE-2.md), `fizz-engine/out/archetype-2.fizz`  
**Negative control:** [ARCHETYPE-1](ARCHETYPE-1.md), `fizz.pulse.v1`

Archetype 3 does not hunt a prettier BPM. Archetype 2 already ran the theory's search and lost a scoreboard that a finer grid wins by construction. This pass replaces that scoreboard, names the tapes as what the code actually split, and proves the parsimony rule on synthetic audio whose meter is known.

The `.mov` stays an exhibit. It is not the pass.

The two-tape rebuild of this archetype is [MVP-SOLUTION.md](../research/MVP-SOLUTION.md). **Active calibration** is [ARCHETYPE-3-BANDIT-WITNESS.md](ARCHETYPE-3-BANDIT-WITNESS.md) with runtime under [research/frameworks/archetype-3/](../../research/frameworks/archetype-3/). This file stays the HPSS calibration record. `out/archetype-3.fizz` is not overwritten. Pipeline id for the witness is `archetype-3-bandit-witness`; compiled two-tape output remains `archetype-3-two-tape` per MVP-SOLUTION.

## What failed

`fizz.meter.v2` wrote a legal 1.1 tape. Schema, raw stamps, reconstruction, and the lab proof panel all worked. The caption lost the Archetype 2 pass rule.

| | Archetype 1 caption, scored on the 226 bed voters | Archetype 2 |
|--|--|--|
| Search | Every onset, joint `(b, k, φ)`, `k = 8` allowed | Owner voters, `k = 1` then a menu, `k = 8` forbidden |
| BPM | 215.33203125 | 161.4990234375 |
| `k` | 8 | 6 |
| Mean \|residual\| | 7.51 ms | 14.54 ms |
| Coverage inside 12 ms | 1.00 | 0.49 |
| Verdict | Negative control | **Fail** |

Those two coverage numbers are not a comparison. Slot length at 215.33 BPM and `k = 8` is about 35 ms, so a 12 ms budget covers a large fraction of every slot. Slot length at 161.5 BPM and `k = 6` is about 62 ms. The coarser grid has fewer places to land. Coverage near 1.00 is what a fine net does. Pass rule 5 in Archetype 2 required the coarse caption to match that coverage and to beat its residual. A simpler grid was graded on a metric that gets easier as `k` grows.

The second failure is the name `vocal`. Both tapes are HPSS. Percussive energy is an owner candidate. Harmonic energy is not speech, not a syllable tape, and not evidence of a sung relation. The file still stores the harmonic stream as `vocal` and reports `locked` `1:1`. That label is ahead of the probe.

## Retired rule

Archetype 2 pass rule item 5 is retired:

> Coverage at least the Archetype 1 caption `(215.33203125, k = 8)`, and a lower weighted mean residual.

Do not retune `θ`, the coverage toll, or the BPM prior so 161.5 wins that comparison. Do not put `k = 8` back in the menu to inflate coverage. `out/archetype-2.fizz` stays on disk as the failed exhibit. `fizz.pulse.v1` stays runnable and is not retuned.

## Fair scorecard

Score one event list at a time. The list for the tactus is the owner voters only.

Residual is always reported at a declared `k`. A residual at `k = 8` is never placed next to a residual at `k = 6` without the slot length beside both.

For a caption `(b, φ, k)` and events with weights `w_i`:

```text
E(b, φ, k) = Σ w_i |t_i - nearest_grid(t_i; b, φ, k)| / Σ w_i
C(b, φ, k) = Σ w_i 1{|r_i| ≤ θ} / Σ w_i
slot_ms(b, k) = 60000 / (b * k)
```

`θ` stays 12 ms. `E` at `k = 1` is the tactus score. `C` is only compared inside one menu.

The legal menu is still `{2, 4}`, then `{3, 6}`, then `{5, 7}`. `k = 8` is a diagnostic row. Its coverage is stored and marked `incomparable`. It cannot win, lose, or veto a caption.

Parsimony on that menu is unchanged. Let `C*` be the best coverage in the menu. The accepted `k` is the coarsest entry, in menu order, with `C(k) ≥ C* - 0.04`. Report `C*` and `C(chosen)` together. A chosen coverage of 0.49 is a fact about that `k`. It is not a loss to a finer illegal grid.

The Archetype 1 tempo is rescored on the same owner voters at `k = 1`, using its stored phase. That number may be compared with Archetype 2's `E` at `k = 1`. If 161.5 loses that beat-level score, the tactus fit failed and the diagnosis is meter. If 161.5 wins or ties at `k = 1` and only loses the old coverage test, the diagnosis is the retired rule. Archetype 3 computes both before anyone changes the search.

Octave aliases still share one grid class. The 100–135 band still names a class after it wins. `prior_in_loss` stays false.

## Tape identity

HPSS is a probe. It is not a transcription.

| Code object | What the audio is | What the file may claim |
|--|--|--|
| Percussive onset envelope | Transient energy after `librosa.effects.hpss` | Owner candidate. Stream id may stay `bed`. Claim level `hypothesis`. |
| Harmonic onset envelope | Pitched energy after the same split | Non-voting tape. Stream id may stay `vocal` so 1.1 readers do not break. Claim level `harmonic_not_speech`. |
| Speech syllables | Not measured | No relation may be described as speech, sung, or a vocal lock. |

`relation` math may still run on the harmonic tape. The stored subject is `hpss_harmonic`. A `locked` `1:1` result means harmonic onsets land on the percussive meter. It does not mean a singer is on the beat.

The lab says this in the header. A proof row that only says `vocal` is a failed calibration, even if the JSON field is still `vocal`.

A human ear check is a separate todo, thirty events, counted into `kick / hat / pitched / syllable / other`. That count is not inferred by the agent from the picture. Until it exists, the `.mov` relation stays an unlabeled hypothesis.

## What passes

Pass is the synthetic suite. Each fixture is generated PCM, deterministic, no `.mov`, no network, checked in unit tests.

| ID | Signal | Required caption |
|--|--|--|
| F1 | Clicks every 500 ms, 120 BPM, 16 bars | Owner accepts. `E` at `k = 1` under 5 ms. Accepted `k` is 2 or 4, not a triplet. |
| F2 | F1 plus a dense irregular cloud on the other envelope | Cloud does not move BPM while the click tape owns. |
| F3 | Clicks at 140 BPM | 70 and 140 share one class. Stored name follows the naming rule. `prior_in_loss` is false. |
| F4 | Events on a triplet grid at 120 BPM | Accepted `k` is 3 or 6. Binary coverage loses by more than 0.04. |
| F5 | Uniform random onsets, no period | `meter_owner = none`, mode `raw`, no invented BPM. |
| F6 | Events on quarter notes, with a copy of the same file scored as if `k = 8` were legal | Legal menu still accepts `k` in `{2, 4}`. The `k = 8` row is present and `incomparable`. |
| F7 | Two envelopes, harmonic landings on the click grid | Relation may be `locked`. Proof subject is `hpss_harmonic`, and the rendered label is not "speech". |

F6 is the bug Archetype 2 hit. A fixture that fails F6 means the scorecard still lets a fine grid veto a coarse one.

The `.mov` convert is an exhibit tape, pipeline `archetype-3-calibration`. It passes the build only when:

1. F1–F7 pass.
2. The exhibit contains the fair scorecard, including Archetype 1 rescored at `k = 1` on the owner voters.
3. The `k = 8` row is `incomparable`.
4. The harmonic tape is marked `harmonic_not_speech`.
5. Two converts of the exhibit match bytes.
6. `out/archetype-2.fizz` is unchanged.

A different BPM on the exhibit is not a pass and not a fail. The scorecard's diagnosis field is `meter`, `retired_rule`, or `unseparated`. That string is the result.

## Lab

Same desk. No detector import.

A 1.0 file and the Archetype 2 file still open as they do now.

An Archetype 3 file adds a verdict strip:

- diagnosis: `meter`, `retired_rule`, or `unseparated`
- `E` at `k = 1` for the accepted tactus and for the rescored Archetype 1 tempo
- chosen `k`, `C(chosen)`, `C*`, slot length
- a struck row for `k = 8` labeled `incomparable`
- header chip `HPSS harmonic, not speech` on the non-owning lane

The strip is read from `proof.scorecard`. The lab does not recompute a grid to decide the verdict.

## Schema

`fizz-1.1.0` stays the schema of `out/archetype-2.fizz`. Do not add required fields to it. `segment_test: not_run` remains true for that file.

`fizz-1.2.0` is the calibration file. It keeps every 1.1 reconstruction check and adds `proof.scorecard` and `proof.probe`. `additionalProperties` stays false.

```yaml
probe:
  method: librosa.hpss
  owner_stream: bed
  owner_claim: hypothesis
  other_stream: vocal
  other_claim: harmonic_not_speech

scorecard:
  theta_ms: 12
  owner_voter_count: int
  tactus:
    accepted: { bpm, origin_ms, E_k1 }
    archetype1_resampled: { bpm: 215.33203125, origin_ms, E_k1 }
  subdivisions:
    - { k, coverage, slot_ms, chosen, comparable: true }
  incomparable:
    - { k: 8, bpm, coverage, slot_ms, reason: finer_than_menu }
  diagnosis: meter | retired_rule | unseparated
  diagnosis_rule: >
    meter if accepted E_k1 is worse than archetype1 E_k1 by more than 2 ms
    retired_rule if accepted E_k1 is not worse and the old coverage test would have failed
    unseparated if other_claim is harmonic_not_speech and no ear count is stored
```

`unseparated` does not wipe a `meter` or `retired_rule` tactus result. Store both: `tactus_diagnosis` and `identity_diagnosis`. Identity on this probe is `unseparated` until the ear count exists.

Reconstruction is unchanged: `t_ms = t_snap + residual_ms` within `time_tolerance_ms`.

## Out of this pass

Demucs, Silero, Whisper, syllable alignment, pitch, `edit_cut`, Test F tempo segments, the ultra curve, FizzRanked Algo, `φ`, difficulty, gold musical labels of the `.mov`, `mir_eval`. No new packages. No copy of the movie into a repo. No commit unless asked. The parent runs the `.mov` after the synthetic suite is green. Agents do not need the movie to finish F1–F7.

## Todos

### fizz-format

- [x] Add `schema/fizz-1.2.0.schema.json`. Draft 2020-12. `additionalProperties: false`. 1.1 reconstruction fields stay required.
- [x] `proof.probe` and `proof.scorecard` required on 1.2, with the enums above. `k = 8` only legal inside `incomparable`.
- [x] `validate.py` selects the schema from `fizz_version`. 1.0 and 1.1 validators stay. 1.2 runs the same residual equality check.
- [x] Pytest: a hand-written 1.2 document with a comparable `k = 8` row fails. A 1.2 document with that row under `incomparable` passes. `out/archetype-2.fizz` still validates as 1.1 if present, and the 1.0 fixture still passes.
- [x] `npm run check-fixture` runs ajv on 1.0, 1.1, and a small 1.2 fixture.

### fizz-engine

- [x] `scorecard.py` is pure. It takes events, two captions, `θ`, and the menu. It does not import librosa or `_grid_cost`. It returns `E`, `C`, `slot_ms`, `comparable`, and `tactus_diagnosis`.
- [x] Unit test F6 in `scorecard.py` with no audio: quarter-note times, `k = 8` coverage higher, verdict still accepts `{2, 4}`, `k = 8` marked `incomparable`.
- [x] `tests/fixtures_audio.py` writes F1–F5 and F7 wavs in `tmp/` from numpy. Tests do not commit wavs.
- [x] F1–F5 and F7 call `fit_meter` on those wavs and assert the required captions. F2 asserts the irregular cloud is not in the voter list.
- [x] F3 asserts 70 and 140 share a cost and `BPM_PENALTY_PER_BPM` does not appear in `meter.py`.
- [x] `convert.py` gains `--pipeline archetype-3`. It writes `fizz_version: 1.2.0`, `pipeline_id: archetype-3-calibration`, `tempo_algo: fizz.meter.v2`, plus `probe` and `scorecard`. Default pipeline stays `archetype-2` until F1–F7 are green, then the default becomes `archetype-3`.
- [x] Archetype 3 rescores the stored Archetype 1 tempo at `k = 1` on owner voters. It does not re-run `find_global_pulse` to get a new negative control.
- [x] `identity_diagnosis` is `unseparated`. No code path writes `speech` or `sung` for an HPSS stream.
- [x] Two archetype-3 converts are byte-identical on a synthetic wav. JSON `sort_keys=True`.
- [x] Do not change `SNAP_BUDGET_MS`, `COVERAGE_MARGIN`, or the subdivision menu in order to move 161.5.
- [x] Do not run the `.mov` inside the agent. Do not overwrite `out/archetype-2.fizz`.

### fizz-lab

- [x] Types accept 1.2. 1.0 and 1.1 still parse. A 1.1 file does not show the new strip.
- [x] Verdict strip reads `tactus_diagnosis`, both `E_k1` values, chosen `k`, coverages, and slot length.
- [x] `incomparable` rows render struck, with the reason `finer_than_menu`.
- [x] Non-owning lane title is `harmonic, not speech` when `other_claim` is `harmonic_not_speech`.
- [x] Inspector shows claim level next to the stream id.
- [x] `npm run build` succeeds. Opening a file is still a local file input. No movie copied into the repo.

### fizz-ranked

- [x] This document.
- [x] Theory §9 points here for how coverage is compared.
- [x] Ontology row E6.
- [x] Check the boxes above only from tests. The exhibit BPM is not a checkbox.
- [x] After the parent converts the `.mov`, paste the scorecard into a Result section at the bottom of this file. Do not edit the required-caption table to match it.

### Ear check, human

- [ ] Thirty events on the exhibit, mixed across both lanes. Counts for kick, hat, pitched instrument, syllable, other. Recorded in the Result section.
- [ ] If syllable count on the harmonic lane is under half of that lane's sample, keep `harmonic_not_speech`.
- [ ] If it is mostly syllables, the next archetype may budget an aligner. This one still does not add Whisper.

## Synthetic result

Re-ran `fizz-engine` pytest after the tactus gate, the excess-coverage selector, and the fixture repairs: **15 passed**. `out/archetype-2.fizz` is still the failed exhibit (`98819cf52caa…`). Schema 1.1 was not edited. Default pipeline is `archetype-3`.

`SNAP_BUDGET_MS` (12), `COVERAGE_MARGIN` (0.04), and the subdivision menu were not changed. The owner gate is a different measurement: mean distance from each beat to its nearest voter, capped at half a beat, refused above 40 ms. Off-beat subdivisions do not count. Scorecard `E` at `k = 1` is still the mean miss of every voter.

- F5 is irregular clicks. The tactus gate returns `no_grid` (`no_grid_tactus_residual`).
- F7 is clicks plus notes on the same beats. HPSS keeps a harmonic lane (the test requires at least four harmonic onsets) and the relation is `locked`.
- `_refine_tactus_caption` still searches ±2 BPM. It minimizes the beat-to-voter distance, not the mean miss of every onset. The searched BPM is added to `proof.octave.aliases`.

The movie was converted after this suite. The ear check stays open.

## Exhibit result

Two converts of `v15044gf0000dbhbbt7og65nf0rvfm8g.mov` matched bytes. Output is `fizz-engine/out/archetype-3.fizz` (`6b8e64f47d17…`). `out/archetype-2.fizz` hash is still `98819cf52caa…`. Media hash and duration match the binding fixture (105380 ms). `fizz_version` is `1.2.0`. `accuracy.mode` is `raw`. `meter_owner` is `none`. `grid_subdiv` is null. Warning: `no_grid_tactus_residual`. `identity_diagnosis` is `unseparated`. `tactus_diagnosis` is `meter`.

The scorecard records the caption that was measured and then refused. It is not a shipped grid. Tempo segments are empty.

| | Measured caption, not shipped | Archetype 1 tempo at its stored phase |
|--|--|--|
| BPM | 162.874 | 215.33203125 |
| Origin | 118.108 ms | 11.610 ms |
| `E` at `k = 1`, 226 bed voters | 87.48 ms | 69.13 ms |
| Beat-to-nearest-voter residual | 116.5 ms | — |
| Menu row marked chosen | `k = 2`, raw coverage 0.153 | not a candidate |
| `k = 8` coverage | 0.525, `incomparable` | — |

116.5 ms is over the 40 ms gate, so the file ships no meter. 87.48 ms is still worse than 69.13 ms by more than the 2 ms margin, so the diagnosis stays `meter`: the tactus failed, and the retired `k = 8` rule is not what refused the file.

Raw coverage at `k = 6` is 0.411, higher than `k = 2`. Excess over the uniform chance rate is about 0.020 at `k = 6` and 0.023 at `k = 2`. The finer class does not clear the 0.04 margin, so the menu stops. `k = 5` and `k = 7` are not rows. `k = 8` stays incomparable.

`proof.octave.chosen_bpm` is null because nothing shipped. The alias list includes the measured 162.874 BPM (and 81.437, 325.748) along with the tempogram class 80.75 / 161.50 / 323.00.

Archetype 1 is rescored at the origin stored in `out/run-a.fizz`, 11.610 ms. That is the 69.13 ms in the table.

Both lanes are still on the tape: 586 bed events, 604 harmonic events. Relation is `independent` with coverage 0, because a relation is only classified after a grid ships. The harmonic stream id is still `vocal`. The claim is still `harmonic_not_speech`.

## Remaining code gaps

1. **This clip has no tactus to ship.** The gate is doing that on purpose. The two-tape rebuild is [MVP-SOLUTION.md](../research/MVP-SOLUTION.md): cinematic dialogue / music / effects, then a beat tracker on music and stressed syllables on dialogue. This exhibit stays the HPSS control.
2. **HPSS is not speech.** Identity stays `unseparated`. The harmonic stream id is still `vocal`. Harmonic is not a vocal performance, and percussive is not a music bed.
3. **Not in this calibration file.** The rebuild’s gold marks, syllable tape, and meter-on-beats probe. The ear count is still a person. FizzRanked Algo stays a parallel lane.

## Done when

F1–F7 pass. The lab can show a 1.2 file whose fine-grid row cannot veto the caption, and whose second lane does not call itself speech. The `.mov` scorecard separates a bad tactus from the retired coverage rule, and the bad tactus is not shipped. No snap budget, coverage margin, or menu entry was moved to force that result.
