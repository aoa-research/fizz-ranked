# MVP solution — two tapes for talking over music

> **Archive notice — 1 November 2026:** `beta-archive`. This is no longer the MVP solution; it is future automated-authoring research. The current solution is [V1 Alpha](../alpha/MVP-V1-ALPHA.md).

**Status:** `beta-archive`; former controlling solution  
**Date:** 31 October 2026  
**Primary clip:** `v15044gf0000dbhbbt7og65nf0rvfm8g.mov`, 105380 ms, `sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2`  
**Archetype:** 3, rebuilt. The calibration exhibit stays on disk. This file is the next pass.

FizzRanked does not need to understand every transient in arbitrary media to reach MVP. For talking-head videos with background music, it needs to isolate dialogue from music well enough to produce two independent performances: a musical beat tape and a stressed-syllable tape.

That is the problem. Contracts, refusal, and the play map stay in force. They are no longer the missing system.

| Document | Role |
|---|---|
| This file | Solution, Archetype 3 rebuild, experiments, todos |
| [archive/CS-PROBLEM.md](archive/CS-PROBLEM.md) | Evidence ledger through 31 October 2026. Proofs and haul numbers live there |
| [../prd/FIZZRANKED-ENGINE.md](../prd/FIZZRANKED-ENGINE.md) | Semantic tape proof: DnR-v3 witness, BandIt separator, source-specific transducers, two tapes or refusal |
| [ARCHETYPE-3-BANDIT-WITNESS.md](../prd/ARCHETYPE-3-BANDIT-WITNESS.md) | BandIt bracket witness: infra, profiles, todos |
| [../prd/FIZZ-TRANSIENT-THEORY.md](../prd/FIZZ-TRANSIENT-THEORY.md) | Meter law. θ stays 12 ms |
| [../prd/FIZZRANKED-ALGO.md](../prd/FIZZRANKED-ALGO.md) | Play map. Parallel work. Does not block this experiment |
| [../prd/BUILD-ENGINE-ALGO.md](../prd/BUILD-ENGINE-ALGO.md) | Lane list. Perception lanes now score in layers |
| [TAPE-1.md](TAPE-1.md) | Haul ledger. No row in it is retired by naming this stack |
| [../../research/frameworks/haul/LEDGER.md](../../research/frameworks/haul/LEDGER.md) | Measured probes |

---

## What stays true

Perception and deterministic compilation are different systems. A media hash does not guarantee semantic truth. Raw observations stay. The engine may refuse a meter. Speech does not vote for musical tempo. One generic onset list is not a tape. The live runtime never reruns perception. Human correction and provenance are part of the edition hash. The ASU clip showed superposition and separator leakage. A plausible BPM is not a grid.

```text
P : probabilistic perception
C : deterministic tape compilation
V : deterministic verification
```

The live runtime consumes a frozen edition. It does not separate, transcribe, or discover a meter again.

`P` is no longer one unresolved function from media to events. It factors:

```text
Pseparator : mixture → DX / MX / FX stems
Prouter    : media → content archetype
Pspeech    : DX → syllable candidates
Pmusic     : MX → beat / downbeat candidates
Peffects   : FX → physical-event candidates
Pselector  : candidates → playable events
```

`C` then emits two product tapes, one product tape, or a refusal. `V` is the existing meter. It runs on accepted music events only.

```text
mixed audio
├── DX dialogue  → stressed-syllable tape
├── MX music     → beat / downbeat tape
└── FX effects   → evidence only, no tape in this pass
```

Internally the separator still estimates three stems. The product compiles two.

---

## Archetype 3

Archetype 3 is this experiment. [ARCHETYPE-3.md](../prd/ARCHETYPE-3.md) remains the calibration record. `fizz-engine/out/archetype-3.fizz` remains the HPSS exhibit. The two-tape pass uses pipeline id `archetype-3-two-tape` and writes probes under `research/frameworks/archetype-3/`. It does not replace the exhibit file.

### Exhibit that stays

Two converts matched bytes. `fizz_version` `1.2.0`. `pipeline_id` `archetype-3-calibration`. `meter_owner` `none`. `accuracy.mode` `raw`. Warning `no_grid_tactus_residual`. `identity_diagnosis` `unseparated`. `tactus_diagnosis` `meter`.

| | Value |
|---|---|
| Exhibit | `fizz-engine/out/archetype-3.fizz` (`6b8e64f4…`) |
| Failed earlier exhibit | `fizz-engine/out/archetype-2.fizz` (`98819cf52caa…`) |
| Bed events | 586 |
| Harmonic events | 604 |
| Beat-to-nearest-voter residual | 116.5 ms |
| Scorecard `E` at `k = 1`, 226 bed voters | 87.48 ms |
| Archetype 1 tempo at its stored phase, same voters | 69.13 ms |
| Harmonic stream id | `vocal` |
| Harmonic claim | `harmonic_not_speech` |

Schema `fizz-1.2.0` has `additionalProperties: false`. The evidence graph does not go inside that file. F1–F7 stay the synthetic meter suite. `SNAP_BUDGET_MS` (12), `COVERAGE_MARGIN` (0.04), the subdivision menu `{2, 4}` / `{3, 6}` / `{5, 7}`, and the 40 ms owner gate do not move.

The thirty-event ear check on the exhibit is still a person. This spec does not fill it. A method sketch such as stressed syllables in “surprised / girlfriend / ASU” is an illustration of the speech path. It is not a label.

### What those tapes were

HPSS asks whether energy looks horizontally sustained or vertically sudden. It labels the first bucket harmonic and the second percussive.

```text
HPSS harmonic ≠ vocal
HPSS percussive ≠ music bed
```

Speech contains both shapes: vowels are harmonic, consonants are percussive. Music contains both shapes: sustained tones are harmonic, attacks are percussive. The 586 and 604 events are activity in two non-semantic filters. They are not low-quality versions of two performances. Both lanes were stored as `music_onset`. The harmonic lane’s claim already says `harmonic_not_speech`.

Open-Unmix tested a different taxonomy: singing vocals, drums, bass, other. That is music-production separation. The ASU clip is spoken dialogue, background music, and room sound. Its failure does not show that semantic separation is impossible. It shows that a song splitter is the wrong question.

The same onset picker then wrote on the order of 537–606 events on every stem, including 606 events on a residual that held about 0.5% of mix energy. The picker normalizes whatever it is given. Tiny leakage becomes locally significant peaks.

```text
Failure 1: wrong source taxonomy
Failure 2: one onset detector for every source
```

Replacing HPSS with a cinematic separator addresses failure 1. Running that separator into `librosa.onset` recreates failure 2. The onset picker is a required negative control in the bake-off. It is not the tape generator.

```text
librosa onset strength = raw evidence
```

Final event kinds for this archetype:

```text
speech_nucleus
speech_attack
music_beat
music_downbeat
fx_impact
edit_cut
```

`speech_attack` and `fx_impact` may be stored as evidence. They do not become playable notes in this pass. `edit_cut` comes from the picture probe already in the haul. It splits music sections. It does not own a meter.

### Clip this pass is allowed to claim

Measured on the mix, before BandIt:

- Speech activity covers on the order of 74 of 105 seconds.
- Open-Unmix assigned about 81% of mix energy to its vocal stem.
- Music was active in about 28% of frames on an absolute gate.
- Speech and music were simultaneously loud in about 14% of frames.

That is a dominant spoken foreground plus a quieter intermittent bed. It is the talking-head-plus-BGM archetype. Exact fractions stay in the [ledger](../../research/frameworks/haul/LEDGER.md).

The legal result of the two-tape pass is one of:

```text
two_tapes
music_only
speech_only
both_refused
```

A shipped BPM with hundreds of undifferentiated onsets is not a result.

### Perception

No custom training in this pass. Orchestration, then refusal.

```text
canonical decode
   ↓
BandIt v2 source + configuration + checkpoint-multi.ckpt
   ├── DX dialogue
   ├── MX music
   └── FX effects
```

Code: [bandit-v2](https://github.com/kwatcharasupat/bandit-v2), Apache-2.0. Weights: [Zenodo 10.5281/zenodo.12701995](https://doi.org/10.5281/zenodo.12701995), CC BY-SA 4.0. Primary checkpoint `checkpoint-multi.ckpt` (446.7 MB, md5 `fea2868787551b0cff36cfcf7c3622a3`). `checkpoint-eng` is a second row only if the multilingual run is ambiguous and disk allows. Do not download the other language checkpoints. Stem names in the DnR config are `speech`, `music`, `sfx`. Map them to DX, MX, FX in the evidence graph.

These are distinct CS objects:

| Artifact | What it is | Needed on the worker? |
|---|---|---|
| DnR-v3 | Dataset generator and benchmark | No |
| BandIt | Architecture/model family | Lineage only |
| BandIt v2 | Runnable PyTorch implementation | Yes |
| `checkpoint-multi.ckpt` | Trained parameter state | Yes |

DnR-v3 does not run on the ASU clip. Its supervision has already been compressed into the checkpoint weights.

DnR v3 is cinema-like, with multilingual speech, loudness simulation, and mastering. The ASU encode is compressed, speech-heavy, quiet in the music, cut, and possibly reverberant. BandIt is the first baseline whose taxonomy matches the clip. It is not assumed to win.

The official BandIt v2 `inference.py` currently hardcodes CUDA. The untouched research entry point therefore expects an NVIDIA worker. CPU or Apple MPS is a new execution profile requiring a verified wrapper; it is not assumed merely because PyTorch supports those devices.

**Music path**

```text
MX
→ absolute activity segmentation
→ Beat This on MX, and the same model on the mixture
→ beat and downbeat probabilities
→ stable sections
→ Fizz meter verifier, frozen constants
→ beat tape, or refusal
```

Beat This asks for beats. It does not ask for every transient. [beat_this](https://github.com/CPJKU/beat_this), MIT on the code and the published weights. Some training files are copyrighted or under limited Creative Commons terms. The README leaves that assessment to the user. Research row until that is accepted for a product dependency.

Activity uses the haul’s absolute gate: frame RMS above `0.05` times the mix 95th-percentile frame RMS. A gate relative to a quiet stem’s own loudness is how the drum stem looked active most of the time. Sections do not bridge a gap longer than `SECTION_GAP_MS` (500), and they do not bridge an `edit_cut`. Those are pipeline constants stored on the profile. They are not theorems.

Difficulty filters one tape. They are not three warps and they are not φ.

| Arrangement | Music targets | Speech targets |
|---|---|---|
| Easy | Downbeats | Stressed nuclei |
| Medium | Quarter-note beats | Playable syllable nuclei |
| Hard | Beats plus subdivisions the verifier already accepted | No extra phonetic events inside the 12 ms budget |

**Dialogue path**

```text
ASR on the mixture
ASR on DX
→ merge or record the dissent
→ forced phonetic alignment on DX
→ stress template
→ acoustic vowel-nucleus snap
→ playability filter
→ stressed-syllable tape
```

The mixture may recognize words better, because the speaker dominates this encode. The dialogue stem may time them better and may be damaged by separation artifacts. Both transcripts are claims. Agreement raises confidence. Dissent is stored.

Whisper word starts are not the playable times. The playable stamp is the vowel nucleus. Alignment says where the phone is. The acoustic peak inside that phone is the stamp. `NUCLEUS_SEARCH_MS` is 40: the search window around the aligned vowel. The stored time is the peak. That window is not θ.

Timing path: faster-whisper tiny, already cached, on the mixture (haul row R04) and again on DX. Alignment is WhisperX (BSD-2) with its wav2vec2 phone model when it fits in memory. Stress labels come from a CMU-style dictionary (`g2p-en` or an equivalent BSD/Apache dictionary). Espeak and the `phonemizer` package are GPL and are not product dependencies. MMS checkpoints stay unused until their license is read. Montreal Forced Aligner is not this path: this machine has no conda, and the v0 aligner is WhisperX.

`speech_attack` may be kept as a raw stamp. It does not snap onto the musical grid.

**Effects path**

```text
FX → evidence, energy fraction, no product tape
```

Hallway noise, cloth, and separator leakage would fill a tape. A later rule may admit a high-confidence impact only while speech is inactive. That rule is not in this pass.

**Paired evidence**

```text
Beat This on the mixture
Beat This on MX
```

Same tempo and phase raises confidence. Stem residual under 40 ms while the mixture residual stays over 40 ms is an obvious stem improvement. Otherwise the grid refuses with `beat_sources_disagree`. The prettier BPM is not silently shipped.

```text
ASR on the mixture
ASR on DX
```

Matching words in a ±200 ms window support a nucleus. A word that appears only on MX and matches the dialogue transcript is speech leakage, not a lyric.

Music grid is accepted when all of these hold:

- MX has enough absolute-gate energy to form a section.
- Beat confidence is stable inside that section.
- Mixture and stem agree within 1 BPM after octave fold and 40 ms of phase, or the stem improvement above is obvious.
- Speech leakage in MX is recorded. Matched-word time above 10% of MX active time flags `speech_leak_high`. Beats inside leaked regions do not vote. The rest of the section may still face the verifier.
- The frozen Fizz verifier accepts the voting beats. Residual over 40 ms is `no_grid`.

Speech events are accepted when all of these hold:

- VAD finds speech on DX.
- At least one ASR candidate clears its own confidence floor, stored on the profile after the first run, not tuned to force a tape.
- A phonetic alignment succeeds.
- An acoustic nucleus exists inside `NUCLEUS_SEARCH_MS` of the aligned vowel.
- The event is a stressed nucleus for the easy tape, or any nucleus that passed the filter for the medium tape.

Speech events never enter the voter list.

### Compiler and verifier

`fizz_engine.contracts` already refuses unresolved generators, including HPSS `percussive` and `harmonic`. This pass adds policy, it does not weaken that refusal.

| Input | Compiler result |
|---|---|
| Empty graph | `evidence_empty` |
| HPSS labels, or any generator outside the resolved set | `generators_unresolved` |
| `librosa.onset` peaks offered as a product tape | `onset_not_a_tape` |
| FX or `fx_impact` offered as a product tape | `effects_not_a_tape` |
| Speech nuclei offered as meter voters | `speech_not_voter` |
| Beat This on mixture and MX disagree, and the stem is not an obvious improvement | `beat_sources_disagree` |
| Music events whose beat residual exceeds 40 ms | verifier `no_grid` |
| Resolved speech nuclei and accepted music beats | two tapes |
| Resolved speech, music refused | `speech_only` |
| Accepted music, speech refused | `music_only` |

`verify_compile` today returns `unchecked` when a typed tape exists. This pass wires accepted music beats into the existing `fit_meter` constants and writes the real grid or `no_grid`. It does not listen a second time inside the verifier. Owner is `music_bed` or `none`. Speech can ship beside `no_grid`.

From the compiler onward, the same evidence graph, human corrections, and policy are byte-identical. Detector reruns across machines are held to semantic tolerances: integer timestamps, stable order, confidence quantized to four decimal places. A media hash is not that claim.

The computation hash binds:

```text
media hash
pipeline graph hash
model-weight hashes
decoder and profile version
parameters and seed
backend and precision profile
canonicalization version
evidence-graph hash
human correction set
compiler-policy version
verifier version
```

### What 12 ms is

θ = 12 ms is the grid-commitment limit in the theory. Once a music event is committed, the engine may move it by at most that much, and events outside it stay raw. The provisional Fizz window is about 35 ms, with player and device error taking most of it. That argument is in the theory. It is not a requirement that Whisper or a syllable detector land inside 12 ms.

```text
observation uncertainty     speech nuclei may sit in a 35–50 ms playability window
grid estimation error       the 40 ms owner gate, then E at k = 1
snap displacement           θ = 12 ms, music events only
runtime and device error    live runtime, not this archetype
```

The 35–50 ms speech window is a candidate for human agreement in H3. It is not a measured result, and it is not a retune of θ.

The full timing sum still includes decode uncertainty, attribution error, warp approximation, and calibration residual. This archetype bounds the first four lines above. Warp and device terms stay with the algo and the live runtime.

### Three stacks, one interface

All three emit an evidence graph and face the same compiler and verifier.

**Stack A, this pass.** Pretrained. BandIt v2, Beat This on MX, Whisper plus alignment and stress on DX. No training.

**Stack B, later.** When a soundtrack is identified, fingerprint it, align a clean reference, and beat-track the reference. Ducking and compression then matter less. BandIt remains the fallback for unidentified music. Shipping a commercial reference’s beat map waits on the rights memo. AcoustID-class fingerprint code is often LGPL. Research identification only until that is cleared.

**Stack C, after A shows where it fails.** Fine-tune BandIt on FizzMix: talking over quiet BGM, ducking, limiting, AAC, room reverb, jump cuts, sped or pitched music, music that itself contains singing, sparse taps. Because the mixture is constructed, stems and event times are known. A later joint head may emit syllable, beat, and impact probabilities from the shared encoder. CC BY-SA weights mean a fine-tune is share-alike. No training on this Mac in Stack A.

### How this clip can be scored

The ASU encode has no original DX, MX, and FX stems. Separation SDR on the movie is not available. Three tests are:

1. DnR-v3 test excerpts, where the stems exist. Do not download the 6,000-clip training split onto this machine.
2. A synthetic ASU-like fixture we mix ourselves.
3. Human marks on an excerpt of the real clip. Score the tapes, not a separation number we cannot compute.

Bake-off rows, same excerpt, same transcribers after the separator:

```text
mixture only
HPSS
Open-Unmix
BandIt v2
a pinned CDX 2023 cinematic baseline, license read before download
```

Demucs official weights are research-only. The cinematic baseline is a research row until its checkpoint and license are written down. Do not invent a filename.

Questions, each scored on its own layer:

- Did dialogue, music, and effects move into the right stem?
- How much speech leaked into MX, and how much music remained in DX?
- Did Beat This stabilize on MX relative to the mixture, to HPSS, and to Open-Unmix?
- Did the music tape stop firing on speech?
- Did the speech tape stop firing on music?
- How many generated events did a human keep?
- Does the level feel connected to the picture?

Hypothesis, not a result: HPSS stays a spectral cloud. Open-Unmix may peel speech and still use the wrong music taxonomy. BandIt improves the stems. BandIt plus the onset picker stays bad. BandIt plus Beat This and syllable alignment is the first pair that can look like two performances.

### Machine

The current machine is an Apple M2 with 8 GB unified RAM and little free disk. It is not the canonical BandIt v2 worker. The official entry point assumes CUDA, the memory is shared with macOS, and MPS parity has not been established.

Use the Mac for contracts, scorecards, listening, gold marks, and sequential downstream probes after stems return. Install local research tools under `research/frameworks/archetype-3/`, never into `fizz-engine/.venv`. One torch model at a time.

Use a disposable NVIDIA worker for separation. Planning profile: 4 GB VRAM floor, 8 GB comfortable, 16 GB host RAM, chunked batch-one inference. Those are deployment estimates; the first manifest must record measured peak RAM, peak VRAM, chunk size, and wall time.

The checkpoint is 446.7 MB. Wavs and checkpoints are gitignored. The movie is not copied into a repo. The haul wavs under `research/frameworks/haul/audio/` are not overwritten. BandIt’s decode rate is whatever the checkpoint hparams say. DnR v3 configs name 48 kHz. If hparams disagree with that, hparams win and the profile records the rate. No commit unless asked.

### Execution and demo economics

BandIt v2 is an asynchronous offline compiler stage. It is not loaded during play and it has no real-time latency requirement.

First proof:

```text
start one on-demand NVIDIA GPU
→ clone/pull the pinned worker
→ cache checkpoint-multi.ckpt
→ upload the ASU excerpt and synthetic twin
→ run all separator rows
→ download stems and provenance
→ stop the GPU
```

Do not build an endpoint before the separator passes. A manually started RunPod-style pod or equivalent is the cheapest engineering path.

If Stack A passes and the app needs automatic compilation, package the same worker as a Modal function or RunPod Serverless job that scales to zero. Sequentially run BandIt, unload it, run speech alignment, unload it, then run beat tracking. Throughput optimization waits for demand.

Hugging Face is optional:

- A Space is useful only if we want a public Gradio demo.
- An Inference Endpoint can scale to zero, but it still requires our custom container because BandIt v2 is not a ready Transformers pipeline.
- GPU Spaces are billed while Starting or Running, so forgetting to sleep an upgraded Space creates unnecessary idle spend.

Planning prices on 31 October 2026:

| Surface | Current planning rate | Role |
|---|---:|---|
| [Modal L4](https://modal.com/pricing) | about $0.80/hour, per second | Recommended app-era scale-to-zero job |
| [Modal A10](https://modal.com/pricing) | about $1.10/hour, per second | Alternative |
| [RunPod Serverless 24 GB](https://www.runpod.io/pricing) | about $0.69–$1.10/hour, per second | Equivalent container worker |
| [Hugging Face T4 Space](https://huggingface.co/docs/hub/en/spaces-gpus) | $0.40/hour, per minute | Public demo UI |
| [Hugging Face L4 Space](https://huggingface.co/docs/hub/en/spaces-gpus) | $0.80/hour, per minute | Public demo UI |

Budget assumptions before measurement:

| Demo scope | Budget |
|---|---:|
| Warm 105-second clip | under $0.10 |
| Cold job including model load | $0.05–$0.50 |
| Ten clips in one warm batch | under $2 |
| Initial proof with debugging and reruns | $10–$25 |

The actual neural forward pass may cost less than one cent. Cold starts and debugging dominate. Annotation and engineering time dominate the entire experiment.

---

## Corrections to the ledger

The archived document is right about contracts and wrong about where the hole is. It treats `P` as one mystery. The hole is a known three-source separation problem, then a transcriber per source, then a selector. MVP solves two of the three outputs, for one archetype.

1. **HPSS was not a failed semantic separator.** It was a harmonic-versus-percussive probe wearing the names `bed` and `vocal`.
2. **Open-Unmix tested song stems.** Spoken dialogue over a soundtrack is cinematic separation. BandIt trained on DnR v3 is the first baseline in that taxonomy.
3. **Meter residual is not the separation score.** EN-SEP used to ask whether a stem’s beat residual fell under 40 ms. That bundles separator quality, transcription quality, and the verifier. A good stem through the onset picker still fails, which is what the Open-Unmix rerun did. Each layer has its own scorecard below.
4. **The onset picker is raw evidence.** It is not the music tape, the speech tape, or the effects tape.
5. **12 ms commits a grid.** It does not define Whisper accuracy or syllable accuracy.

---

## Hypotheses

| Id | Claim | Pass |
|---|---|---|
| H1 | Semantic separation helps downstream transcription | BandIt beats mixture, HPSS, and Open-Unmix on the event scorecard, not on “the stem sounds cleaner” |
| H2 | Isolated music can support a beat tape | Stable beats, low phase drift, leakage handled, verifier accepts, a human does not redraw. Otherwise the music lane refuses |
| H3 | ASR plus phonetic templating can support a speech tape | Nuclei agree with human marks inside the candidate speech window, and the keep rate is high |
| H4 | Two tapes are enough for this archetype | Dialogue and music are recognizable performances. FX exists internally and is not a third lane |
| H5 | Unlabeled social video is the wrong first training set | Synthetic mixtures and a small gold set supervise. Held-out videos test, surface failures, and calibrate confidence. They are not stem ground truth |

---

## Experiments

### 1. ASU human gold

A person marks 30–60 seconds of the exhibit. Not the agent.

- Speech regions
- Desired stressed-syllable events
- Audible music sections
- Music beats and downbeats, where the person can hear them
- Events that must not become notes

Smallest file, `fizz.gold.v0`:

```yaml
clip_id: string
media_hash: sha256:…
excerpt: { t0_ms: int, t1_ms: int }
archetype: talk_bgm
marks:
  - { t_ms: int, t1_ms: int|null, generator: speech|music_bed|edit|fx|unclear,
      kind: speech_region|speech_nucleus|music_section|music_beat|music_downbeat|edit_cut|do_not_play,
      source: human }
keeps: []   # filled after a tape exists: { event_id, keep: bool }
```

The thirty-event ear check in Archetype 3 can be this excerpt or a separate sample. Either way a person writes it.

### 2. Separation bake-off

Same excerpt through mixture, HPSS, Open-Unmix, BandIt v2, and a pinned cinematic Demucs or CDX 2023 baseline once its license is known. The generic onset picker runs as a negative control and is excluded from the final comparison.

### 3. Specialized transcription

Beat This on MX versus librosa onsets on MX. Alignment plus vowel nuclei on DX versus Whisper word starts on DX. This splits failure 2 from failure 1.

### 4. Synthetic ASU twin

Rights-clean, constructed:

```text
clean expressive speech
+ quiet background music
+ sparse hallway effects
+ ducking, reverb, limiter, AAC
```

Known stems, transcript, syllable times, beat grid, and effect times. This is the scientific test the real clip cannot provide. Components must be lawful to mix. Do not use the exhibit’s audio as a stem.

### 5. Small archetype corpus

About 20–40 clips, scored by stratum, never as one global accuracy:

```text
talk + BGM          ← MVP stratum
talk without music
music-first montage
ASMR / task demonstration
dense skit / adversarial
```

---

## Scorecards

### Source

On DnR excerpts and the synthetic twin, where stems exist:

- Dialogue, music, and effects separation metrics
- Speech leakage into music
- Rhythmic energy left in dialogue
- Stem activity and overlap, absolute gate
- Reconstruction: the three stems plus any residual account for the mixture

On the real clip, leakage and activity only. No invented SDR.

### Event

- Beat and downbeat F1 at more than one timing window
- Speech-nucleus F1 against human marks
- Stressed-syllable precision and recall
- Cross-lane duplicate rate
- False events caused by leakage
- Refusal correctness: a bad section refuses, a good section does not

### Product

Authoring utility is the optimization target.

- Fraction of generated events a human keeps
- Correction time per 30 seconds
- Fraction of target clips that ship two tapes
- Human rating of whether picture and tapes feel connected
- Whether the edit is local or a total redraw

---

## Candidate gate

Proposed, not declared. The first annotation session may move the numbers. The shape of the gate stays.

> On talking-head-plus-BGM clips, at least 70% produce two recognizable tapes, with at least 80% of selected events kept by a human, and no complete redraw.

For each accepted clip: the music grid is stable or the music lane refuses; speech produces recognizable emphasized syllables or the speech lane refuses; cross-lane ghosts are uncommon; weak sections may refuse; failure degrades to one tape. The system does not fabricate a rhythm to fill a hole.

---

## Build order

The archived Part XI finished contracts and the play map before any further separator. That hid the product question. The order is now:

1. Freeze this two-tape archetype. Exhibit files stay. Meter constants stay.
2. Annotate the ASU excerpt.
3. Build one synthetic twin (diagnostic cassette: [fixture/generate.py](../../research/frameworks/archetype-3/fixture/generate.py)).
4. Run the [BandIt witness](ARCHETYPE-3-BANDIT-WITNESS.md): local CPU smoke, then CUDA canonical P0/P1 within the cost cap.
5. Add Beat This on MX.
6. Add transcript, phonetic alignment, and stressed-syllable extraction on DX.
7. Compare downstream tapes with HPSS and Open-Unmix, onset picker included only as the negative control.
8. Implement the refusal and confidence rules.
9. Test the stratified 20–40 clip set.
10. Decide what requires custom training from those failures.
11. Build FizzMix from the failures.
12. Fine-tune BandIt and small event heads.
13. Later, an FX tape and audiovisual conditioning.

Handwritten `.fizz` play-map work continues in parallel. It does not substitute for this experiment, and this experiment does not retune the play map.

---

## Todos

Boxes flip when the artifact exists. The exhibit BPM is not a checkbox. The agent does not mark the gold.

### Freeze

- [ ] `out/archetype-3.fizz` and `out/archetype-2.fizz` hashes unchanged after this work.
- [ ] Pipeline id `archetype-3-two-tape` documented in the probe header. No write to `fizz-engine/out/archetype-3.fizz`.
- [ ] Evidence sidecar `research/frameworks/archetype-3/evidence.json`. Schema 1.2 is not extended.
- [ ] `SNAP_BUDGET_MS`, `COVERAGE_MARGIN`, the subdivision menu, and the 40 ms gate unchanged.
- [ ] Movie not copied into a repo. Haul wavs not overwritten.

### Contracts

- [ ] Policy refusals `onset_not_a_tape`, `effects_not_a_tape`, `speech_not_voter`, `beat_sources_disagree` in `fizz_engine.contracts`, with tests.
- [ ] A graph of one `speech_nucleus` and one `music_beat` compiles. Speech is absent from the voter list.
- [ ] HPSS labels still refuse.
- [ ] Onset peaks on a stem still refuse as a product tape.
- [ ] FX claims can sit in the graph and cannot become a tape under this policy.
- [ ] Two compiles of the same graph and policy are byte-identical.
- [ ] Computation record stores weight hashes, profile, seed, evidence hash, and human-correction hash.
- [ ] Accepted music beats call the existing meter. `unchecked` is no longer the success grid for this pipeline.

### Gold and fixture

- [ ] `fizz.gold.v0` validates. A mark with a generator outside the enum fails.
- [ ] Experiment 1 file exists, written by a person, for a 30–60 s excerpt. Empty keeps are legal before a tape exists.
- [ ] Experiment 4: one synthetic twin with known stems, transcript, nuclei, beats, and effect times. Components are rights-clean. Wavs stay gitignored. The generator script is checked in.

### Perception probes

- [ ] Canonical decode at the checkpoint’s rate. Profile records rate, backend, and precision.
- [ ] Remote worker manifest records implementation revision, checkpoint hash, GPU model, peak RAM/VRAM, chunk size, runtime, and measured job cost.
- [ ] First proof is a manually stopped on-demand GPU session. No always-on endpoint.
- [ ] BandIt `checkpoint-multi` on the excerpt. DX, MX, FX wavs plus energy fractions. Research venv only.
- [ ] Absolute-gate activity on each stem. Overlap fractions. Speech-leak flag.
- [ ] Negative control: librosa onset counts on DX, MX, and FX, stored as raw evidence, refused as tapes.
- [ ] HPSS and Open-Unmix rows reused from the haul where the excerpt matches, or rerun on the excerpt. Same transcribers downstream.
- [ ] Cinematic baseline row: checkpoint name, hash, and license, or `blocked` with the reason. No guessed filename.
- [ ] Beat This on the mixture and on MX. Section list. Disagreement or obvious improvement recorded.
- [ ] faster-whisper tiny on the mixture and on DX. Dissent recorded. No full private transcript pasted into the repo.
- [ ] Phone alignment and stress template. Nucleus stamps. Word starts kept as a comparison row, not as the tape.
- [ ] Espeak, `phonemizer`, and MMS not installed for this pass.
- [ ] DnR scoring uses a handful of test excerpts after the archive size is checked against free disk. The 6,000-clip train split is not downloaded.

### Scorecards and gate

- [ ] Source, event, and product scorecards each have a table in `research/frameworks/archetype-3/SCORE.md`.
- [ ] H1–H4 each have a pass, fail, or `blocked` line. H5 is a constraint on later training, not a number on this clip.
- [ ] Result enum is `two_tapes`, `music_only`, `speech_only`, or `both_refused`.
- [ ] The 70% / 80% gate is labeled proposed until experiment 5. Experiment 5 is not started by inferring labels.

### Explicitly later

- [ ] Stack B fingerprint, after a rights read.
- [ ] Stack C FizzMix and fine-tune, after the failure list from Stack A.
- [ ] FX as a playable lane.
- [ ] Play-map implementation on handwritten `.fizz`. Parallel, not a substitute.

---

## Solution

FizzRanked’s missing system is not a universal onset detector. It is a semantic media-to-performance compiler. For the MVP archetype, talking over background music, a DnR-trained cinematic separator estimates dialogue, music, and effects. A music-specific tracker transcribes the music stem into beats and downbeats. A speech-specific pipeline combines ASR, phonetic alignment, and acoustic vowel-nucleus detection to transcribe dialogue into stressed syllables. Effects stay non-playable. Those candidates enter a deterministic compiler that selects or refuses two tapes. The existing meter verifier may then accept a musical grid. HPSS and Open-Unmix failed because their taxonomies and their downstream event detectors did not match this problem. Archetype 3’s exhibit is that failure, left on disk. The research question is now falsifiable: does BandIt plus source-specific transcription produce two tapes that humans keep without redrawing?

---

*End of document.*
