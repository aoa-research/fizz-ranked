# Build: FizzEngine and FizzRanked Algo

> **Archive notice — 1 November 2026:** `beta-archive`. This construction program belongs to the former audio-first engine and is not the current implementation plan. See [V1 Alpha](../alpha/README.md).

**Status:** `beta-archive`; former construction program  
**Date:** 30 October 2026  
**Law:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md), [FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md)  
**Registry:** [ONTOLOGY.md](../ONTOLOGY.md)  
**Does not control:** product build order ([GOALS.md](../GOALS.md)), rights ([legal/](../legal/README.md)), or the meta a musician authors

The two proofs are the law. This file is how they get built. A lane is a single falsifiable claim, with a fixture, a pass rule, and one layer it is allowed to fail in. Stem separation is one engine lane. It feeds observations. It does not close the engine, and the algo does not wait for it.

---

## 0. Claim

> FizzEngine is built when theory tests A–G each have a fixture that passes, and a miss on a gold clip is blamed on exactly one layer: detection, separation, ownership, meter, subdivision, segmentation, relation, or serialization.
>
> FizzRanked Algo is built when algo tests A–H each have a fixture that passes, including the case where the engine returned `no_grid`.
>
> A player-facing edition is a later bridge (G1–G5). It starts only after both of those are true on one rights-clean clip.

Three clocks stay distinct. Media time \(t\) is the encode. The engine beat is a hypothesis on \(t\). Play time \(\tau\) is one standard tempo per section, produced by a warp \(W\). The game judges \(\tau\). The audit inverts through \(W\) to the hashed edition, which includes the frozen evidence and the compiler policy, not a fresh perception pass.

FizzRanked is two systems. The offline compiler is media → evidence graph → typed tape or refusal → play map → edition. The live runtime is edition plus calibrated inputs → judgements → score → replay. The live runtime does not redo separation, transcription, or meter discovery. `fizz convert` today is a pinned perception prototype plus the meter veto. It is not that compiler.

The exhibit movie is a calibration clip. It has already refused a meter (beat residual 116.5 ms, mode `raw`). Retuning that file is not the build.

---

## 1. What already stands

These are fixtures. None of them is a proved engine, and none of them is an algo.

| Object | What it shows | Where |
|---|---|---|
| Schema 1.0 | A file binds to a media hash | `fizz-format` |
| Archetype 1 | Mixed onsets, 594 events, 215.33 BPM, \(k = 8\). The caption the theory vetoes | `fizz-engine/out/run-a.fizz` |
| Archetype 2 | HPSS tape that failed its own coverage rule. Rule 5 is retired. Hash `98819cf52caa…` | `out/archetype-2.fizz` |
| Archetype 3 synthetics | F1–F7 pass. \(k = 8\) cannot win. Excess coverage prefers the coarser grid. 15 engine tests | `fizz-engine/tests` |
| Archetype 3 exhibit | Two converts, byte-identical, hash `6b8e64f4…`. Owner `none`. Warning `no_grid_tactus_residual`. Scorecard \(E\) at \(k = 1\) is 87.48 ms against Archetype 1 at its stored phase, 69.13 ms. Diagnosis `meter` | `out/archetype-3.fizz` |
| Lab verdict | A 1.2 file can show the scorecard. A refused grid is labeled measured, not shipped | `fizz-lab` |
| Algo | The proof, the worked bars, the play-map schema. No runtime | [FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md) |

Constants that stay put while lanes are built: snap budget 12 ms, coverage margin 0.04, subdivision menu \(\{2,4\},\{3,6\},\{5,7\}\), owner beat-residual gate 40 ms, prior band 100–135 as a name and not a loss term. `segment_test` is `not_run`. `prior_in_loss` is false. Identity is `unseparated`. The ear check on the exhibit is empty.

---

## 2. Two builds, one handoff

```text
rights-clean media
  → Engine lanes EN-*     .fizz on t          may be raw
  → Algo lanes  AL-*      play map on τ       only if a meter shipped
  → Meta                  ε, depth, targets   musician, blocked on G2
  → Runtime scorer        inputs on τ         blocked on G2
```

The engine promise to the algo is: raw stamps, downbeats or an explicit refusal, one owner, relations, reconstruction. If that promise is missing, the algo emits no play map.

The algo promise to a meta author is: one attractor tempo per section, the section cuts, and a minimum correction \(\varphi^\*\) for each accuracy tolerance \(\varepsilon\). Harder arrangements use a larger \(\varepsilon\) and a smaller \(\varphi^\*\). They share the tape, the cuts, and the attractor. They do not share the warp.

Synthetic algo fixtures do not need the movie, a separator, or a rights grant. They need a hand-written `.fizz` whose downbeats are known. That work runs beside the separation lane, not after it.

---

## 3. Engine lanes

Theory tests A–G are the rows. The empirical hypotheses in theory §7 are the rows that have no test letter yet. Pass means the falsifier in theory §8 holds for that lane’s fixture. A lane that “finds a nicer BPM” by moving a constant has failed.

### EN-BIND — identity

| | |
|---|---|
| Test | Theory obligation 1. Ontology E0 |
| Claim | The observations belong to one encode. One changed media byte invalidates ranked use |
| Now | `fixture`. Schema binds the known `.mov` hash |
| Pass | Validator rejects a file whose hash or reconstruction does not match |
| Must not | Treat a preview file as a chart |

### EN-RAW — preservation and reconstruction

| | |
|---|---|
| Test | Theory I1, I2, I3. Test E. Ontology E4 |
| Claim | Raw \(t\) never moves. Address, residual, snap strength, and committed time rebuild \(t_\mathrm{snap}\) |
| Now | `specified` for 1.1 fields. 1.2 adds the scorecard. Reconstruction tests exist for the schema |
| Pass | Every addressed event in a musical file satisfies the contract equality. A raw file has no committed grid |
| Must not | Store a snapped time in place of the stamp |

### EN-DET — observations

| | |
|---|---|
| Test | Theory Test A |
| Claim | Each tape is a point process on the media clock: time, confidence, detector id. The detector is replaceable |
| Now | HPSS peak-pick wrote 586 and 604 events that are not performances. Onset strength stays raw evidence. Product tapes are beats and stressed syllables, per [MVP-SOLUTION.md](../research/MVP-SOLUTION.md) |
| Pass | Per-stream precision and recall against a human onset list, reported per class, never as one blended score |
| Must not | Let the onset picker choose the BPM |

### EN-SEP — performances, before the picker

| | |
|---|---|
| Test | Theory §7, first hypothesis. The layer called “stream separation” in §8 |
| Claim | Dialogue, music, and effects are the separator’s three stems. Each source then gets its own transcriber. Effects contribute no voters in the MVP |
| Now | `specified`. HPSS is a spectral-shape probe, not dialogue-versus-music. Open-Unmix ran and tested song stems. The two-tape plan is [MVP-SOLUTION.md](../research/MVP-SOLUTION.md) |
| Research | [TAPE-1](../research/TAPE-1.md) remains the haul. Archetype 3’s next pass separates DX / MX / FX, then transcribes each source. The onset picker is a negative control |
| Pass | Four layers, scored apart: separation, source-specific transcription, playable-event selection, then the frozen meter. A stem that only sounds cleaner does not pass. Residual under 40 ms is the meter layer alone |
| Second probe | If text leaks speech into drums, mask the mouth and the room in the picture, same model. Demucs drums are a second opinion on the same chunks. Official Demucs weights stay research-only, as [PRD-1](PRD-1-fizz-engine.md) already says |
| Must not | Enter `fizz convert`. Invent a tactus the stem does not have. Store lyrics or audio inside `.fizz` |

This lane may refuse the music tape, the speech tape, or both. A beat residual over 40 ms refuses the grid only. It does not grade separation or transcription.

### EN-TYPE — what the spike is

| | |
|---|---|
| Test | Theory §7, second hypothesis. PRD event types |
| Claim | A playable event has a job. For the two-tape rebuild those jobs are `speech_nucleus`, `music_beat`, `music_downbeat`, and `edit_cut`. The exhibit schema still uses the older onset enum |
| Now | The exhibit file is still `music_onset` on both HPSS lanes. The rebuild’s kinds are `speech_nucleus`, `music_beat`, `music_downbeat`, and `edit_cut` |
| Research | On a clean speech stem, a word draft then a speech aligner. The playable time is the vowel nucleus. The consonant attack stays a raw stamp and does not snap. Singing takes a written lyric line and a duration model. Open speech aligners miss singing. Pitch hold distinguishes a sung vowel from a spoken one after the stem exists. basic-pitch, Apache-2.0, may mark note attacks on an instrumental stem |
| Pass | A human ear check agrees the type on a sample. Speech events are absent from the voter list. Sung events may lock. `mixed_unclear` is the review queue |
| Must not | Call an HPSS lane speech. Put Whisper word times, which are coarser than 12 ms, directly on the grid |

### EN-OWN — owner or refusal

| | |
|---|---|
| Test | Theory Test B, I5, I6. Ontology E2 |
| Claim | One tape proposes the bar. `edit` and `unclear` never own. No owner is a successful `no_grid` |
| Now | `fixture` for refusal. The exhibit’s nearest voter sits 116.5 ms from the beat, over the 40 ms gate. A true bed owner on a real clip is `specified` |
| Pass | Engine and human label choose the same owner, or both choose none. Speech-only audio returns `no_grid`. A quiet bed still owns when a denser vocal is only locked to it |
| Must not | Average the streams into one tempo. Let event count pick the owner |

### EN-TAC — tactus before subdivision

| | |
|---|---|
| Test | Theory Test C. Ontology E6 for the scoreboard |
| Claim | Fit \(b\) and phase at \(k = 1\) on owner voters only. Octave aliases compete once. The 100–135 band names the winner. It does not create it |
| Now | `fixture` on clicks (F1, F3) and on the exhibit’s refusal. The ±2 BPM search minimizes beat-to-voter distance. The measured BPM is stored in the alias list |
| Pass | Accepted grid is octave-equivalent to the label. Archetype 1, rescored at its stored phase, is the comparison row. Diagnosis `meter` means the tactus lost. Diagnosis `retired_rule` means the fine grid was the unfair yardstick |
| Must not | Search \(k\) inside the tactus fit. Move the prior into the loss |

### EN-SUB — subdivision parsimony

| | |
|---|---|
| Test | Theory Test D, Proposition 2 |
| Claim | Inside the legal menu, the coarsest \(k\) within 0.04 excess coverage wins. Excess is raw coverage minus the hit rate a uniform cloud would get from a grid that fine. \(k = 8\) is stored and cannot win |
| Now | `fixture` on synthetics. F4 triplets land on 3 or 6. F6 quarter notes do not crown \(k = 8\). On the exhibit the menu stops at \(k = 2\) and that row is not shipped |
| Pass | No finer menu entry is admitted unless its excess clears the margin. A triplet fixture beats binary by more than 0.04. A binary fixture does not grow a triplet |
| Must not | Compare a coarse grid to \(k = 8\) and call that a failure |

### EN-REL — the other tapes

| | |
|---|---|
| Test | Theory Test G. Ontology E3 |
| Claim | After the owner is frozen, every other tape is `locked`, a ratio in \(\{1{:}1, 3{:}2, 4{:}3, 5{:}4\}\), or `independent` |
| Now | `specified`. F7 locks a harmonic stem that HPSS actually split, on a click grid. The exhibit has no grid, so its relation is `independent` with coverage 0. Phase concentration on a real second tape is unproved |
| Pass | Genuine 3:2 is named. An accidental near-3:2 stays `independent` or `locked`, whichever the label says. Speech over a bed does not move the bed’s BPM |
| Must not | Fit a compromise tempo. Describe an HPSS lane as sung |

### EN-SEG — tempo segments

| | |
|---|---|
| Test | Theory Test F |
| Claim | A second tempo is admitted only when a split beats one global caption by the toll. Beat position stays continuous across the split |
| Now | `segment_test` is the constant `not_run` |
| Pass | A genuine tempo change splits. Detector jitter on a constant tempo does not. One tempo per bar loses to the toll |
| Must not | Free the phase at every bar |

### EN-CUT — edits

| | |
|---|---|
| Test | Theory I4 |
| Claim | Phase is free at file start and after `edit_cut` only. A conversational turn boundary frees phase on the speech tape alone |
| Now | No cut detector. PySceneDetect is named in PRD-1 as optional and is not in the converter |
| Pass | A hard splice resets phase. A sentence over a continuing bed does not |
| Must not | Treat every silence as a new meter |

### EN-GOLD — the failure has an address

| | |
|---|---|
| Test | Theory §8. Ontology E5. PRD-1 §9 |
| Claim | 20–40 clips, labeled in the lab, scored per class. The written exit is either “compose-from-OSS is enough” or “this class needs a trained head,” with the failing clips named |
| Classes | Speech only. Sung monophonic. Music only. Music under talk. Hard edits. Fast pitched-up mashup. Plus the adversarial list in theory §8: steady bed plus arrhythmic speech, vocal-only chant, 70/140 octave, one triplet fill, real 3:2, near-3:2, edit, jitter, tempo change, chipmunk stretch |
| Now | `intuition`. The exhibit is one clip, and its ear count is blank |
| Pass | Every miss cites one layer. Authoring utility: a human makes a chart without redrawing the tape |
| Must not | Train a model before that sentence names a class OSS cannot label. Infer the ear count from the picture |

### EN-LAB — the desk that can refuse

| | |
|---|---|
| Test | PRD-1 §7. [LAB-AUDITION.md](LAB-AUDITION.md) |
| Claim | One playhead. Raw stamp is what ticks. Owner, relation, rejected hypotheses, and a raw file are visible. The lab does not detect |
| Now | Partial. Verdict strip exists for 1.2. Audition clock, lane arm, and ding are specified against the Archetype 2 tape |
| Pass | A refused exhibit shows `no grid` and the measured scorecard. A musical file shows owner and relation. Two people can mark the same gold event |
| Must not | Import the engine. Snap the tick onto a grid the ear is there to judge |

---

## 4. Algo lanes

Algo tests A–H. Fixtures are small `.fizz` files with known downbeats, or the adversarial cases in algo §10. No lane here opens the movie. No lane here calls a separator.

The runtime does not exist. Status of A0–A3 is `specified` because the proof says what would count as true. Status of A4 is `intuition`.

### AL-IN — take the engine or stop

| | |
|---|---|
| Test | Algo Test A. Invariant I1, I6 |
| Claim | Downbeats come from a shipped meter. `no_grid` yields no play map. The `.fizz` bytes are not rewritten |
| Pass | The exhibit, and any other raw file, produces no warp. A musical fixture produces observed bar durations \(L_m\) |
| Must not | Estimate a new BPM from audio |

### AL-SECT — sections and the attractor, together

| | |
|---|---|
| Test | Algo Tests B–C. Proposition 8. Ontology A1 |
| Claim | Section cuts and \(b^\*\) are one model-selection. \(b^\*\) is the geometric median of observed bar tempos inside the engine’s tactus octave, then a name. One tempo per bar loses unless a boundary pays the toll |
| Pass | Four bars within 5% become one integer \(b^\*\). One 150 BPM bar inside a 122 section is refused or split. It is not averaged into a third tempo |
| Must not | Relabel the engine BPM and call that a warp |

### AL-MACRO — the unique bar warp

| | |
|---|---|
| Test | Algo Test D. Proposition 1, 2, 3. Ontology A0 |
| Claim | Once \(b^\*\) and the sections are chosen, each admitted bar has one scale \(\alpha_m\). Playback rate is \(1/\alpha_m\). The map pins every admitted downbeat. Identity warp on bars outside \(\varepsilon\) is rejected |
| Pass | \(W(d_m) = \tau_m\). A chart that only relabels BPM disagrees with the play chart by the accumulated bar error in Proposition 2. Bars already inside \(\varepsilon\) keep \(\alpha = 1\) |
| Working bound | \(\alpha \in [0.94, 1.06]\) is a hypothesis. The ear sets it. The lane may ship the test with that interval declared, and the interval may move without moving the proof |
| Must not | Stretch one stream and leave the picture on \(t\) |

### AL-PHI — smallest correction, per arrangement

| | |
|---|---|
| Test | Algo D4b, Proposition 3b. Invariant I5. Ontology M3 |
| Claim | \(\varphi \in [0,1]\). \(\varphi = 0\) is the original audio. \(\varphi = 1\) is the metronome. \(\varphi^\*\) is the minimum that leaves remaining log-tempo error inside \(\varepsilon\). A harder arrangement has a larger \(\varepsilon\) and a smaller \(\varphi^\*\) |
| Pass | Two arrangements of one tape share cuts and \(b^\*\). The harder one’s \(\varphi^\*\) is less than or equal to the easier one’s. They share a warp only when they share \(\varepsilon\) |
| Must not | Give the hard chart more audio change than the easy chart. Cap easy at 2:3 inside this lane. That depth cap is meta, and it waits on G2 |

### AL-ANCHOR — one monotone path inside the bar

| | |
|---|---|
| Test | Algo Tests E–G. Propositions 4, 5. Ontology A2 |
| Claim | Micro warp is optional and last. Anchors are one order-preserving path under a slope bound. Independent snaps can reverse time, so they are illegal. If no path scores above zero, the boundary-only path wins |
| Pass | Crossed orders refuse at least one anchor. A pair whose local rate exceeds the slope budget refuses at least one anchor. Two events that want the same grid time become a chord or one of them is refused. A 3:2 vocal keeps its ratio in macro-only mode. A micro warp that claims to preserve 3:2 anchors both sides on the shared map. A per-stream align attempt fails validation |
| Must not | Snap targets and leave the video unwound |

### AL-FILE — the play map round-trips

| | |
|---|---|
| Test | Algo Test H. Invariant I7. Ontology A3 |
| Claim | The file stores knots, slopes, \(c_i = W(t_i)\), and the inverse check. A validator recomputes them |
| Pass | \(W^{-1}(W(t)) = t\) on a dense sample of each bar. Two runs on the same `.fizz` match bytes. Every committed event satisfies \(W^{-1}(c_i) = t_i\) |
| Must not | Hide a second warp in the chart file |

### AL-HEARD — the picture and the sample match the map

| | |
|---|---|
| Test | Ontology A4. Algo §9 |
| Claim | Rendered frames and samples stay inside a declared tolerance of \(W^{-1}(\tau)\). Heard transients stay inside the scoring budget of the canonical committed times |
| Now | `intuition`. Depends on AL-FILE |
| Open measurements | Whether pitch-preserving stretch keeps plosives sharp enough that speech onsets survive. Whether piecewise-linear knots need a monotone cubic so the rate does not corner. Whether a real-time rate change clicks, and whether smoothing can keep the pinned times and the slope proof |
| Pass | A listener accepts the warp on the worked bars, and a measured onset in the render lands inside the declared tolerance of \(W(t_i)\) |
| Must not | Treat a legal memo question as a math failure. Real-time warp and a stored mezzanine are the same \(W\). The asset record differs. Transform permission is required either way. This lane does not grant it |

---

## 5. Order

Lanes in one wave may proceed together. A later wave starts when the earlier wave’s pass cell is true. Separation does not gate the algo synthetics.

| Wave | Lanes | Why this wave |
|---|---|---|
| 0, standing | EN-BIND, the Archetype 1 negative, EN-TAC and EN-SUB on synthetics, EN-OWN as a refusal | Already fixtures. Leave the constants |
| 1 | AL-IN, AL-SECT, AL-MACRO, AL-PHI, AL-ANCHOR, AL-FILE | Hand-written downbeats. Proves the play clock with no detector in the loop |
| 1, beside it | EN-SEP on the exhibit and on one music-only fixture | Answers whether a stem, under the same meter, is a bed |
| 2 | EN-TYPE, EN-REL, EN-SEG, EN-CUT | Need stems or a fixture that already has an owner. Speech-only must refuse. A real 3:2 must name itself |
| 3 | EN-GOLD, EN-LAB gold marks | Human labels. One miss, one layer. The ear check on the exhibit is the first thirty events of this wave, and it stays a person’s count |
| 4 | AL-HEARD | Needs a play map from wave 1 and a render. The stretch interval is settled here |
| After G2 | Meta M1–M2, runtime scorer, edition hash chain | [ONTOLOGY.md](../ONTOLOGY.md). Not this file |

Wave 1 is the comprehensive gap. The engine’s synthetic meter exists. The algo’s synthetic warp does not. The separator is a parallel experiment, not the critical path of the algo.

---

## 6. What this build refuses to absorb

The product spec still requires a timing lab, a shared scorer, arrangements, a rights record, and a curated corpus. Those are real. They are not engine lanes and they are not algo lanes.

| Need | Where it lives | Starts when |
|---|---|---|
| One playhead, lane arm, ding | [LAB-AUDITION.md](LAB-AUDITION.md) | Now, as a desk. It does not detect |
| Keyboard and MIDI on a stable clock | [GOALS.md](../GOALS.md) goal 0 | After a play map exists to judge against |
| Four arrangements a player can tell apart | Ontology G4, M1, M2 | After G2. Easy depth near 2:3 is the musician’s cap, not a second warp |
| Exact window, about 35 ms, for the player | Product spec §9 | After AL-HEARD says how much of that window the render already spent |
| 3–5 rights-clean editions | Ontology C0 | After G5. Open upload stays `refused` until the eight legal steps |
| Chart compiler, harmony, hands | Product spec §12 | After a human can publish a tape without redrawing it |

A failure in those rows does not move an engine constant and does not loosen a warp slope.

---

## 7. Proof rule

A lane moves to `fixture` when its file or test exists. It moves to `proved` when its pass cell holds. This document does not move those statuses. The registry does, in a log line, when the cell is actually true.

“Bad BPM” is not a result. The note names the lane. If two lanes could explain the miss, the clip is not scored until the fixture isolates one of them.
