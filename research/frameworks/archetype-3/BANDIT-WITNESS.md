# BandIt witness — operations

> **Archive notice — 1 November 2026:** `beta-archive`. The recorded Phase 1 result is historical. No GPU or further separator phase is authorized by the MIDI-driven Alpha plan.

Law: [ARCHETYPE-3-BANDIT-WITNESS.md](../../../docs/prd/ARCHETYPE-3-BANDIT-WITNESS.md). Solution context: [MVP-SOLUTION.md](../../../docs/research/MVP-SOLUTION.md).

This directory is **not** imported by `fizz-engine`. Use a dedicated `.venv` here.

**Current execution status:** Phase 1 local CPU smoke succeeded for P0 `v2-multi` on a 12 s S0 slice (`runs/smoke-12s-p0`) and a 12 s ASU excerpt (`runs/smoke-asu-12s`). The review pack is `phase-1/`. `decision.json` is still null. Do not start a paid pod until a person sets `approve_gpu_phase_2` and approves the spend cap.

**Program order:** Phase 1 is local CPU smoke and data delivery. Phase 2 is a rented CUDA session and remains locked until the Phase 1 pack is reviewed, its decision is `approve_gpu_phase_2`, and the user explicitly approves the spend cap. A local failure produces a failure pack; it does not trigger cloud execution.

---

## Layout

```text
archetype-3/
├── BANDIT-WITNESS.md          ← this file
├── README.md
├── requirements.txt
├── analyze.py                 ← merge runs → scorecard.json + SCORE.md
├── sanity.py / leakage.py
├── fixture/
├── profiles/
├── schemas/
├── worker/                    ← inference and CUDA pod scaffolds
├── downstream/                ← transducer placeholders; not yet wired
└── runs/<run_id>/             ← gitignored audio; manifests committed optionally
```

---

## Quick start (S0 stub plumbing only)

```bash
cd research/frameworks/archetype-3
uv venv .venv --python 3.12
uv pip install -r requirements.txt --python .venv/bin/python

# Generate synthetic cassette (wavs gitignored)
.venv/bin/python fixture/generate.py --out fixture/generated

# Verify the artifact path with the deterministic stub.
.venv/bin/python worker/run_separation.py \
  --profile profiles/local-cpu-smoke.yaml \
  --input fixture/generated/mixes/clean_mix.wav \
  --run-id stub-synthetic \
  --stub

.venv/bin/python sanity.py runs/stub-synthetic
.venv/bin/python leakage.py runs/stub-synthetic
```

This proves plumbing only. Do not run ASU or claim semantic separation until the real adapter gate below passes.

---

## Real adapter gate

Before CPU or CUDA inference:

1. Choose either an audited inference-only wrapper or a Fizz-owned adapter over a pinned upstream commit.
2. Replace `HEAD` in `worker/VENDOR.lock` with a full immutable commit.
3. Add a public inference dependency lock. The upstream lock was generated with Python 3.10 and contains private packages; the harness's Python 3.12 environment is not automatically an upstream-compatible model environment.
4. Verify checkpoint MD5 and SHA-256 before loading.
5. Run one short integration fixture and confirm the adapter emits DX/MX/FX with declared rate, channels, and samples.
6. Verify both success and forced-failure manifests against the schema.

The stable Fizz interface is:

```text
separate(input_wav, resolved_profile, checkpoint)
→ {dx, mx, fx, measurements}
```

The upstream script currently uses Hydra overrides, hardcoded CUDA placement, and `<stem>_estimate.wav` output names. Do not invoke it with the scaffold's argparse flags.

---

## Phase 1 local delivery

The first real run is P0 `v2-multi` on 12 seconds of the S0 cassette. If it succeeds without unsafe memory pressure, repeat the same frozen profile on a 12-second ASU excerpt.

Deliver:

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

A failed load or inference still delivers `decision.json`, `run-manifest.json`, resource usage, and failure details. It never fabricates stems.

Allowed decisions:

```text
approve_gpu_phase_2
continue_local_investigation
blocked_environment
refute_bandit_for_now
```

12 s ASU excerpt (read movie in place; does not copy it into the repo):

```bash
.venv/bin/python worker/decode_excerpt.py --mov /path/to/exhibit.mov --duration-ms 12000 --out runs/smoke-asu/input.wav
```

---

## Phase 2 CUDA canonical session — locked

Entry requires the reviewed Phase 1 decision `approve_gpu_phase_2` plus explicit approval of the spend cap. The intended flow after that gate:

1. Start one CUDA pod sized from the local/integration measurement.
2. Copy the pinned worker and resolved environment lock.
3. Bootstrap one checkpoint through the documented CLI.
4. Build an upload pack with `worker/upload_pack.py --tar`.
5. Confirm its manifest uses archive-relative paths and every expected input exists after extraction.
6. Run P0 on one short S1 input, inspect the manifest, then run the batch.
7. Download `runs/`, verify hashes, and **stop the pod**.
8. Analyze on the Mac only after all run manifests validate.

Hard **$25** cap. If bootstrap fails twice, stop and file `blocked` in SCORE.md.

---

## BandIt v2 vendor

Clone [bandit-v2](https://github.com/kwatcharasupat/bandit-v2) at the full immutable commit in `worker/VENDOR.lock`. `HEAD` is not a pin. Set:

```bash
export BANDIT_V2_ROOT="$PWD/vendor/bandit-v2"
```

`run_separation.py` will expect the checkpoint under `weights/` after the adapter is implemented. The runner must verify the actual bytes; a hash copied from profile YAML is not verification.

**CPU profile:** device selection, autocast, resampling, output naming, and media-shape validation belong in the selected adapter. Do not leave an unrecorded edit inside the vendor checkout.

**Optional:** [bandit-infer](https://github.com/openmirlab/bandit-infer) only after a short CUDA parity fixture matches official stems within a declared tolerance and the audit is recorded.

---

## Checkpoints (first session)

| Key | File | MD5 (v2 Zenodo) |
|---|---|---|
| multi | checkpoint-multi.ckpt | `fea2868787551b0cff36cfcf7c3622a3` |
| eng | checkpoint-eng.ckpt | `9b74787e7f752709ce986ba1b1ac29a9` |

Download URL base: `https://zenodo.org/records/12701995/files/`

P2 original Music64: single file from Zenodo 10160698 — only after P0/P1 complete.

---

## Validation

```bash
.venv/bin/python -c "
import json, jsonschema, pathlib
root = pathlib.Path('.')
schema = json.loads((root/'schemas/run-manifest.schema.json').read_text())
for p in (root/'runs').glob('*/run-manifest.json'):
    jsonschema.validate(json.loads(p.read_text()), schema)
    print('ok', p)
"
```

---

## What gets committed

- Fixture recipe, generator, gold JSON, hash manifest.
- Profiles, schemas, worker scripts, SCORE.md, scorecard.json.
- Run manifests **without** wavs (optional: commit manifests for canonical runs only).

Never commit: `.ckpt`, `.wav`, `.venv`, ASU transcript text.
