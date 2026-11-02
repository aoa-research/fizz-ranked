# Archetype 3 — BandIt witness

> **Archive notice — 1 November 2026:** `beta-archive`. The local/GPU separator witness is frozen future research, not Alpha Phase 1 or Phase 2. See [V1 Alpha](../alpha/README.md).

**Status:** `beta-archive`; former calibration spec. The infrastructure and recorded results are retained for provenance only.  
**Date:** 31 October 2026  
**Calibration exhibit (unchanged):** [ARCHETYPE-3.md](ARCHETYPE-3.md), `fizz-engine/out/archetype-3.fizz`  
**Runtime tree:** [research/frameworks/archetype-3/](../../research/frameworks/archetype-3/)  
**Operational law:** [BANDIT-WITNESS.md](../../research/frameworks/archetype-3/BANDIT-WITNESS.md)

This pass does not ship ranked play. It proves whether a semantic separator recovers enough of a **known ceiling** to make beat and speech tapes worth compiling.

---

## Claim

BandIt v2 is useful for Fizz Archetype 3 if, on a controlled synthetic mixture, its semantic stems recover meaningful downstream beat and speech timing performance relative to the mixture floor, and the same **frozen CUDA profile** produces locally editable tapes on a real ASU excerpt.

That is falsifiable. It is not universal TikTok separation.

---

## Program order

This program is sequential. Phase 2 is not an automatic fallback when Phase 1 is slow or inconvenient.

### Phase 1 — local CPU smoke and data delivery

The first goal is one real P0 `v2-multi` smoke on this M2. No rented GPU is used.

Run order:

```text
S0 signal cassette through the real CPU adapter
→ verify success or failure manifest
→ inspect DX / MX / FX shape and reconstruction
→ record wall time, seconds per second, peak RSS, swap observation, and hashes
→ if operationally safe, run one 12 s ASU excerpt
→ deliver the Phase 1 data pack for review
```

Phase 1 answers:

- Can the official checkpoint be verified and loaded locally?
- Can 12 seconds be processed without destabilizing the 8 GB machine?
- Are three aligned, non-corrupt stems returned?
- What does local inference actually cost in time and memory?
- On the ASU excerpt, is there enough audible semantic movement to justify canonical GPU work?

Phase 1 does not select P0 versus P1, prove utility recovery, or authorize paid infrastructure.

Required Phase 1 delivery:

```text
phase-1/
├── decision.json
├── run-manifest.json
├── profile.lock.yaml
├── stems/dx.wav
├── stems/mx.wav
├── stems/fx.wav
├── sanity.json
├── resource-usage.json
└── listening.md
```

If local inference fails, the failure manifest and measurements are the Phase 1 data. Failure does not silently trigger a cloud run.

### Phase 1 review gate

A person reviews the Phase 1 pack and records exactly one decision:

```text
approve_gpu_phase_2
continue_local_investigation
blocked_environment
refute_bandit_for_now
```

Only `approve_gpu_phase_2`, accompanied by explicit approval of the spend cap, unlocks Phase 2.

### Phase 2 — rented CUDA witness

After approval, rent one short-lived CUDA worker to:

1. reproduce P0 under the canonical profile;
2. run P0 across the S1 variants and ASU excerpt;
3. warm-load P1 and run the identical inputs;
4. download and verify all artifacts;
5. stop the worker; and
6. perform analysis locally.

Phase 2 owns checkpoint comparison, canonical runtime measurement, S1 source metrics, and the inputs needed for S2 utility analysis.

---

## What stays frozen

| Constant | Value | Owner |
|---|---|---|
| Snap budget θ | 12 ms | Engine proof |
| Coverage margin | 0.04 | Engine proof |
| Subdivision menu | `{2,4}` / `{3,6}` / `{5,7}` | Engine proof |
| Owner gate | 40 ms beat-to-nearest-voter | Engine proof |
| HPSS exhibit | `out/archetype-3.fizz` hash | Do not overwrite |
| Schema 1.2 exhibit | `additionalProperties: false` | Evidence sidecar, not inside `.fizz` |

Meter verification stays `fizz_engine.meter` with the same constants. This witness does not retune them.

---

## Witness ladder

The experiment has three gates. Passing an earlier gate does not authorize the claim owned by a later gate.

| Gate | Input | What it proves | What it does not prove |
|---|---|---|---|
| S0 — plumbing smoke | Deterministic signal cassette; stub first, then real model | Paths, hashes, runner lifecycle, manifest/refusal behavior, memory and timing capture | Semantic speech/music/effects separation |
| S1 — semantic separator witness | Rights-clean real speech, real rhythmic music, and real effects with exact target stems | Source allocation, leakage, reconstruction, and checkpoint comparison | Playable Fizz tapes |
| S2 — Fizz utility witness | S1 fixture plus the same frozen transducers at floor/candidate/ceiling | Beat and speech timing recovery; whether BandIt enables the tapes | Universal social-video performance |

The current generated tone/noise fixture is an S0 asset. It must never be cited as S1 or S2 evidence.

---

## Three-level bracket

At S2, every downstream transducer actually runs on three inputs:

| Level | Symbol | Meaning |
|---|---|---|
| Floor | `mix` | Original mixture. No separation |
| Candidate | `bandit_*` | BandIt DX / MX / FX from one checkpoint |
| Ceiling | `clean_*` | Exact per-variant source components that were summed to create the mixture |

**Music beats:** Beat This (or the frozen beat transducer) on `mix`, on BandIt `MX`, and on the exact `clean_music` target.

**Speech nuclei:** The frozen speech transducer on `mix`, on BandIt `DX`, and on the exact `clean_speech` target.

Gold events are evaluator inputs only. They are never copied into a clean-stem prediction. The clean score is the measured transducer ceiling, not a forced score of 1.0.

**Utility recovery** (Fizz evidence, not SDR alone):

```text
recovery =
(F1_bandit − F1_mix)
÷
(F1_clean − F1_mix)
```

When the denominator is zero, record `recovery: null` and `reason: no_ceiling_gap`.

Winner selection uses **downstream Fizz evidence**, not best SI-SDR. SI-SDR still belongs on the synthetic fixture only.

---

## Diagnostic cassettes

### S0 signal cassette

The current deterministic generator produces modulated tones, clicks, filtered noise, and impulses. It is retained for:

- path and sample-rate validation;
- stub and real-runner lifecycle;
- manifest, hash, refusal, and artifact tests;
- reconstruction and channel-shape assertions.

Its outputs are not speech, music, and effects in the learned semantic sense. Whisper, Beat This, SI-SDR, leakage, and utility-recovery results on this cassette are not scientific evidence.

### S1/S2 semantic cassette

Build one **45–60 s** rights-clean clip from actual recorded speech, actual rhythmic music, and actual hallway/tap effects. Retain the source assets, transcript, beat grid, human speech-nucleus marks, and exact post-transform target stems.

| Window (s) | Content |
|---|---|
| 0–8 | Speech only |
| 8–16 | Music only |
| 16–22 | Effects only |
| 22–35 | Speech + quiet music |
| 35–45 | Speech + music + hallway effects |
| 45–60 | Ducking + reverb + limiter + AAC-like band-limit |

From the same sources, produce deterministic variants:

- `clean`
- `music_minus_12_db`
- `music_minus_20_db`
- `ducking_under_speech`
- `room_reverb`
- `codec_proxy` until a real encode/decode fixture exists

For every variant:

1. Gate each source by the declared content windows.
2. Apply music gain and ducking to MX, not to the summed mixture.
3. Declare whether room response belongs to one source or the rendered mixture and retain the corresponding targets.
4. If testing AAC, perform a pinned encode/decode round trip. A low-pass plus soft clip is named `codec_proxy`, not AAC.
5. Write per-variant `target_dx.wav`, `target_mx.wav`, and `target_fx.wav`.
6. Construct `mix.wav` from those exact targets, then record its hash.

The current S0 generator is [fixture/generate.py](../../research/frameworks/archetype-3/fixture/generate.py). Recipe and segment bounds are in [fixture/manifest.json](../../research/frameworks/archetype-3/fixture/manifest.json). The S1 generator and lawful source manifest remain todo. Wavs are gitignored. Recipes, rights/provenance, hashes, and gold event lists are committed.

---

## Real ASU witness

After the synthetic bracket passes operational sanity, run the **same frozen profile** on:

- A **12 s** excerpt (local CPU smoke and first CUDA warm-up).
- A **30–60 s** excerpt aligned to human gold when it exists (ecological witness).

The exhibit movie is read in place. It is not copied into the repo.

ASU has no original DX/MX/FX stems. It cannot score separation SDR. It scores listenability, beat stability on MX, speech intelligibility on DX, downstream event improvement over `mix`, human keep rate, and connectedness.

```text
Synthetic fixture  = scientific source proof
ASU excerpt        = ecological / product witness
```

---

## Checkpoint tournament (three rows, not a zoo)

| Row | Checkpoint | Question |
|---|---|---|
| P0 | BandIt v2 `checkpoint-multi.ckpt` | Default DnR-v3 multilingual generalization |
| P1 | BandIt v2 `checkpoint-eng.ckpt` | English-specialized falsification |
| P2 | Original BandIt Music64 / L1SNR (DnR-v2 era) | Legacy transfer challenger. **Non-blocking** |

Do **not** run in the first paid session: every Bark/ERB/Mel variant, BSRNN baselines bundled in the old repo, Demucs/Open-Unmix rows in that repo, every language-specific v2 checkpoint, or Banquet four-stem models.

Weights: [Zenodo 10.5281/zenodo.12701995](https://doi.org/10.5281/zenodo.12701995) (v2, CC BY-SA 4.0). Original archive ~9.7 GB: [Zenodo 10.5281/zenodo.10160698](https://doi.org/10.5281/zenodo.10160698) — fetch **one** Music64 file only if P2 is unblocked.

If P1 wins speech and P0 wins music, **record** that. Do not build a two-checkpoint hybrid in this pass.

---

## Execution profiles

Two authorities. The Fizz adapter API and artifact contract stay the same; backend and trust level differ.

### Inference implementation gate

The witness owns a stable adapter:

```text
separate(input_wav, resolved_profile, checkpoint)
→ {dx, mx, fx, measurements}
```

Choose and lock exactly one P0 implementation before the first real smoke:

1. audit an inference-only wrapper against official BandIt v2 output on a short CUDA fixture; or
2. pin a full upstream commit and maintain a Fizz-owned adapter plus public inference dependency lock.

`patch or wrapper` is not a runtime choice. The selected implementation, commit, dependency lock, patch hash, checkpoint hash, and parity tolerance enter `profile.lock.yaml`.

The untouched upstream entry point is not the adapter: it uses Hydra configuration, hardcodes CUDA, and emits `<stem>_estimate.wav`. The current scaffold's argparse-style subprocess command is not considered wired until an integration test produces all three stems.

If the upstream research environment is used, its published lock was generated with Python 3.10. Python 3.12 is not the canonical upstream profile unless a separate compatibility witness passes.

### `local-cpu-smoke` — Phase 1

- Purpose: load checkpoint, emit three stems, measure peak RAM, seconds per second of audio.
- Cost: $0 on this M2 (8 GB).
- Input: 12 s S0 signal cassette, then 12 s ASU excerpt only after the real adapter succeeds.
- Rules: one model loaded at a time; batch 1; short chunks; pre-resample to profile rate; float32; no Whisper + Beat This + BandIt concurrently.
- BandIt v2 upstream calls CUDA. CPU execution must be implemented by the selected adapter and identified as a distinct backend profile.
- Original BandIt: CPU documented in upstream README; resample to 44.1 kHz before inference.

**Authority:** exploratory. Does not replace the canonical bake-off.

### `cuda-canonical` — Phase 2, locked

- Purpose: frozen reproducible tournament and production profile candidate.
- Cost cap: **$10–25** per experiment session (dependency debugging guardrail).
- Machine: one manually started CUDA pod (RunPod / Vast / similar). No Hugging Face endpoint. No always-on service.
- Workflow: package worker → upload fixture variants + ASU excerpt → warm-load each checkpoint → run all inputs → download stem bundles + manifests → stop pod → analyze on Mac.

**Entry condition:** the Phase 1 decision is `approve_gpu_phase_2` and the user has explicitly approved the spend cap. No script may provision, start, or submit work to a paid GPU before that record exists.

**Authority:** official witness. `pipeline_profile` and computation hash bind this profile.

---

## Run artifact (kickback)

Every separation run writes under `runs/<run_id>/`:

```text
runs/<run_id>/
├── run-manifest.json      ← validates against schemas/run-manifest.schema.json
├── profile.lock.yaml      ← exact profile + checkpoint md5
├── inputs.json            ← input paths, media hashes, windows
├── stems/
│   ├── dx.wav
│   ├── mx.wav
│   └── fx.wav
├── sanity.json            ← sample counts, peak, NaN, silence, sum reconstruction
├── leakage.json           ← energy matrix + windowed leakage
├── downstream/            ← beat + speech probes per bracket level
└── listening.md           ← optional human notes; not auto-generated
```

The run schema has two valid branches:

```text
status: success
→ stems and measurements required

status: refused | failed
→ failure_stage, reason, exception/exit code, and measurements required
→ stems optional and never fabricated
```

The runner writes a manifest even when checkpoint verification, model loading, inference, or export fails.

A canonical successful manifest requires:

- actual input sample rate and channel count;
- output sample rate, channel count, and sample count per stem;
- checkpoint MD5 and SHA-256 verified from bytes;
- BandIt repository commit and dirty-patch hash;
- Python, PyTorch, torchaudio, backend, and precision versions;
- invoked adapter/profile identifiers;
- chunk size, wall time, peak RSS, peak VRAM where applicable, and measured/estimated job cost;
- hashes for the resolved profile, input, and every output.

Analysis merges runs into [SCORE.md](../../research/frameworks/archetype-3/SCORE.md) via [analyze.py](../../research/frameworks/archetype-3/analyze.py).

---

## Downstream transducers (frozen for the tournament)

Same transducers on every checkpoint and every input level.

| Lane | Transducer | On |
|---|---|---|
| Music | Beat This `final0` | `mix`, BandIt `MX`, `clean_music` |
| Speech | faster-whisper tiny word spans → nucleus proxy v0 | `mix`, BandIt `DX`, `clean_speech` |

v0 speech timing uses word midpoints as a **stand-in** until WhisperX + vowel search lands (MVP-SOLUTION). The bracket still compares floor / candidate / ceiling. Upgrade transducer version in the profile without changing separation runs.

The clean level still runs the model. `run_beats.py` and `run_speech_v0.py` may read gold only inside the evaluator; they may not emit gold timestamps as detector output.

Event scoring uses one-to-one matching and reports precision, recall, and F1 at declared windows. Reuse `research/frameworks/harness/score.py::class_f`; do not use a recall-only approximation.

Meter: `fit_meter` on accepted beats only after Beat This emits `music_beat` claims. θ and 40 ms gate unchanged.

---

## Pass and fail

### Operational pass (per run)

- Three stems rendered; lengths match input.
- Sample rate, channel count, and sample-coordinate mapping are declared.
- No NaNs or infinities; clipping and silence diagnostics are recorded against declared thresholds.
- Sum `dx+mx+fx` vs mixture documented in `sanity.json`.
- Manifest records the frozen implementation, verified checkpoint hashes, backend, precision, chunk seconds, wall time, peak memory, and cost.

An S0 operational pass proves plumbing only.

### Semantic pass (S1, synthetic real-audio fixture)

- Exact per-variant target stems reconstruct the fixture mixture within the declared render tolerance.
- SI-SDR or BSS Eval is computed against those exact targets.
- Leakage is measured against target sources or in source-exclusive windows.
- The P0/P1 comparison uses identical source assets, transforms, media windows, and analysis.

### Utility pass (S2, per checkpoint)

- Beat utility recovery ≥ **0.5** on `clean` variant **or** documented reason in SCORE.md.
- Speech nucleus utility recovery ≥ **0.5** on `clean` variant **or** documented reason.
- All three levels use actual transducer predictions and one-to-one event scoring.

Thresholds are **candidates** until the first SCORE.md fill. The shape of the gate is fixed.

### Ecological pass (ASU, P0 profile only until tournament completes)

- MX exposes a beat track a human can follow **or** music lane refuses honestly.
- DX remains intelligible.
- Human keep rate on generated events ≥ **50%** on the excerpt (proposed; first annotation sets the number).
- Improvement over HPSS/onset baseline documented in SCORE.md.

### Fail closed

- BandIt does not load in either profile after the selected adapter's documented attempt → witness **blocked**, not “try Demucs instead” inside this spec.
- Checkpoint wins on SDR but loses on utility recovery → **not selected**.
- Any run without a verified checkpoint hash, pinned implementation, exact input hash, or valid success/failure manifest → **invalid run**, not a refusal and not evidence.

---

## Relation to engine proof

```text
Pseparator  → this witness (BandIt rows)
Pmusic      → Beat This on MX (downstream/)
Pspeech     → ASR + nucleus v0 on DX (downstream/)
C           → fizz_engine.contracts (later wiring)
V           → fizz_engine.meter (unchanged constants)
```

The witness emits evidence graphs and probes. It does not write `out/archetype-3.fizz`. Pipeline id for compiled output remains `archetype-3-two-tape` per MVP-SOLUTION.

---

## Comprehensive todos

Check boxes only when the described behavior is verified, not merely when a file with the expected name exists. A scaffold is labeled as a scaffold. Costs and timings are recorded in the run manifest, not guessed.

### A. Spec and registry

- [x] This document.
- [x] [BANDIT-WITNESS.md](../../research/frameworks/archetype-3/BANDIT-WITNESS.md) operational steps.
- [x] [ONTOLOGY.md](../ONTOLOGY.md) E9 points at this spec.
- [x] [MVP-SOLUTION.md](../research/MVP-SOLUTION.md) build order step 4 references this witness.
- [x] [research/frameworks/README.md](../../research/frameworks/README.md) lists `archetype-3/`.

### B. Schemas and git hygiene

- [x] `schemas/run-manifest.schema.json` scaffold.
- [x] `schemas/scorecard.schema.json`
- [x] `.gitignore` extended for `.ckpt`, run wavs, worker venv.
- [x] Run schema has conditional `success` and `refused|failed` branches.
- [x] Canonical success requires implementation, environment, checkpoint SHA-256, actual media shape, memory, timing, and cost fields.
- [x] Runner writes a valid failure manifest when verification, load, inference, or export throws.
- [x] Python/jsonschema validation one-liner documented in BANDIT-WITNESS.

### C. Fixtures

- [x] S0 signal manifest and generator exist.
- [x] S0 generator run once; committed hash manifest and event fixtures.
- [x] S0 stub pipeline verifies paths, hashes, reconstruction, and artifact wiring only.
- [ ] S1 rights-clean real speech/music/effects sources selected with provenance.
- [ ] S1 generator gates sources before mixing and emits exact per-variant target DX/MX/FX.
- [ ] Ducking applies to MX only; room/limiter behavior and target ownership are declared.
- [ ] `codec_proxy` renamed, or replaced with a pinned real codec encode/decode.
- [ ] S1 gold beats/downbeats and human speech nuclei correspond to the real semantic sources.
- [x] `fizz.gold.v0` ASU template exists at `gold/asu-excerpt.yaml.template`.

### D. Profiles

- [x] `profiles/bandit-v2-multi.yaml`
- [x] `profiles/bandit-v2-eng.yaml`
- [x] `profiles/bandit-v1-music64.yaml` (optional P2)
- [x] `profiles/local-cpu-smoke.yaml`
- [x] `profiles/cuda-canonical.yaml`
- [x] Profiles gain resolved implementation id, commit/patch hash, environment lock hash, checkpoint SHA-256, expected input/output shapes, and declared tolerances.
- [x] Download v2-multi weights; record md5 in profile lock after first fetch.
- [ ] Download v2-eng only after P0 smoke succeeds.

### E. Phase 1 — inference adapter and local CPU smoke ($0)

- [x] Harness-only Python 3.12 venv exists; it is not yet a validated BandIt environment.
- [x] Choose audited wrapper or pinned-upstream adapter; record the decision.
- [x] Pin a full immutable commit in `worker/VENDOR.lock`; `HEAD` is forbidden.
- [x] Build a public inference dependency lock. Use Python 3.10 for the upstream research graph unless compatibility is separately witnessed.
- [x] Adapter integration test consumes one WAV and emits correctly named DX/MX/FX without the stub.
- [x] Checkpoint bytes are verified before model load.
- [x] P0 processes a 12 s S0 cassette on CPU, or emits a valid refused/failed manifest.
- [x] Peak RSS and seconds per second of audio are recorded; no hard `< 8 GB` pass is claimed if macOS swap obscures resident use.
- [x] Only after S0 real inference succeeds, repeat on a 12 s ASU excerpt.
- [x] Assemble the complete Phase 1 data pack and validate every JSON artifact.
- [ ] A person fills `listening.md` and records the Phase 1 decision.
- [x] Deliver the Phase 1 pack before any rented-GPU action.
- [ ] If using `bandit-infer`, audit a short CUDA parity fixture against official output before granting canonical authority.

### F. Phase 2 — rented CUDA worker (locked)

- [x] `worker/bootstrap.sh`, `run_batch.py`, and `upload_pack.py` scaffolds exist.
- [ ] Phase 1 decision is `approve_gpu_phase_2`.
- [ ] User explicitly approves the session spend cap before provisioning or submitting work.
- [ ] Bootstrap CLI and operations doc agree.
- [ ] Bootstrap installs the selected pinned inference lock and checks out the pinned commit.
- [ ] Upload pack records archive-relative paths; remote batch treats every missing input as a hard failure.
- [ ] Canonical adapter integration test passes on one short S1 input and records GPU/VRAM/runtime.
- [ ] One successful pod session: P0 on all synthetic variants + ASU excerpt.
- [ ] Second warm pass: P1 on same inputs (incremental cost ~one extra weight).
- [ ] P2 only if bootstrap supports original repo without blocking P0/P1.
- [ ] Session cost ≤ $25 recorded in SCORE.md.

### G. Sanity and leakage

- [x] `sanity.py` scaffold — reconstruction, peak, NaN, duration alignment.
- [x] S0 stub pipeline verified on the signal cassette.
- [ ] Sanity preserves and validates channels instead of silently downmixing.
- [ ] Leakage uses exact S1 target sources or source-exclusive windows. Predicted MX/DX energy ratios in overlap windows are not labeled leakage.
- [ ] SI-SDR/BSS Eval runs only where exact per-variant targets exist.

### H. Downstream bracket

- [x] `downstream/run_beats.py` and `run_speech_v0.py` placeholder files exist; they are not transducers.
- [ ] Beat This actually runs on mix / MX / exact target music.
- [ ] Speech v0 actually runs on mix / DX / exact target speech.
- [ ] Gold timestamps are evaluator-only and never emitted as predictions.
- [ ] `analyze.py` reuses one-to-one `harness/score.py::class_f` for precision, recall, F1, and utility recovery.
- [ ] `downstream/run_meter.py` — optional; feeds accepted beats to `fit_meter`; records 40 ms gate outcome.

### I. ASU ecological witness

- [ ] Decode excerpt to `runs/…/inputs/asu-excerpt.wav` locally; hash matches manifest.
- [ ] P0 cuda-canonical stems for excerpt.
- [ ] HPSS and Open-Unmix stems **reused or rerun** on same excerpt for comparison row in SCORE.md.
- [ ] Human listening template in `listening.md` filled by a person.
- [ ] Human keep sheet linked from gold template (not agent-filled).

### J. Scorecard and decision

- [x] `SCORE.md` skeleton with P0/P1/P2 sections.
- [ ] `analyze.py --runs runs/` writes `scorecard.json` validating against schema.
- [ ] Decision line: `proceed` | `proceed_p1_only` | `blocked` | `refute_bandit` with evidence cites.
- [ ] If `proceed`, update MVP-SOLUTION perception todos and schedule Beat This + alignment work.

### K. Contracts (engine repo, parallel)

- [ ] Refusals in `fizz_engine.contracts` per MVP-SOLUTION (not required for witness stem export).
- [ ] Evidence sidecar format matches run downstream probes.

### L. Explicitly out of this spec

- [ ] Hugging Face inference endpoint.
- [ ] Full 105 s ASU movie on CPU.
- [ ] Training or fine-tune.
- [ ] Play-map runtime.
- [ ] Writing calibration `.fizz` exhibit.
- [ ] Twenty-checkpoint grid search.

---

## Done when

### Phase 1 complete

1. S0 signal cassette verifies the non-stub CPU adapter, success/failure manifest lifecycle, hashes, media shape, and resource capture.  
2. `local-cpu-smoke` either succeeds on a 12 s P0 run or produces a schema-valid refused/failed manifest.  
3. If operationally safe, the same frozen profile produces a 12 s ASU stem pack.  
4. The Phase 1 data pack is delivered with resource measurements and human listening notes.  
5. A person records `approve_gpu_phase_2 | continue_local_investigation | blocked_environment | refute_bandit_for_now`.  

### Full witness complete

6. Phase 2 was entered only after explicit approval.  
7. S1 rights-clean semantic cassette reconstructs from exact per-variant target stems and supports valid source/leakage scoring.  
8. `cuda-canonical` completes P0 and P1 within the approved cost cap using a pinned implementation and verified checkpoints.  
9. The same real transducers run at mixture, BandIt, and clean-target levels; one-to-one scoring fills utility-recovery tables.  
10. The ASU excerpt has P0 stems, downstream comparison to its mixture floor, and human listening/keep evidence without invented source metrics.  
11. A one-paragraph `proceed | proceed_p1_only | blocked | refute_bandit` decision cites the exact run ids.  
12. Engine proof constants and `out/archetype-3.fizz` remain unchanged.

---

*End of document.*
