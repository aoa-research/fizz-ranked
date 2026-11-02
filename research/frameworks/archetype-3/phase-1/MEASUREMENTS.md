# Phase 1 measurements

> **Archive notice — 1 November 2026:** `beta-archive`. These measurements are preserved historical evidence and do not define current Alpha work.

Operational record. This is not a human listening judgment. `listening.md` and `decision.json` stay blank until a person fills them.

## Runs

| Run | Input | Status | Wall | s per audio s | Peak RSS |
|---|---|---|---|---|---|
| `smoke-12s-p0` | S0 cassette, first 12 s | success | 508.2 s | 42.35 | 1078 MB |
| `smoke-asu-12s` | ASU excerpt, 0–12 s | success | 472.9 s | 39.41 | 1277 MB |
| `smoke-12s-cpu` | same S0 slice, earlier export bug | failed at wav write after inference | 571.5 s | — | 1071 MB |

Checkpoint `checkpoint-multi.ckpt` SHA-256 `abcfccf65446752a057f4a302c941479a54b7560ebf8d7bca039d2ea98e64cfc`, MD5 `fea2868787551b0cff36cfcf7c3622a3`. Implementation `bandit-infer` @ `8f76499a32112c68f793dab8fe1a00d49b4fbfd5`. Device CPU float32. Cost $0. No GPU was started.

Each successful stem is mono, 48 kHz, 576000 samples (12.000 s). No NaNs.

## Reconstruction

ASU excerpt: sum of DX+MX+FX versus mixture, relative RMS error 0.0041.

## Energy (RMS)

S0 is a synthetic signal, not dialogue. Window 0–8 s is the generator’s “speech” sine; 8–12 s is music.

| Stem | S0 0–8 s | S0 8–12 s | ASU 0–12 s |
|---|---|---|---|
| DX | 2.4e-5 | 2.3e-5 | 0.071 |
| MX | 8.0e-4 | 0.113 | 0.0023 |
| FX | 0.020 | 0.018 | 0.033 |

On the signal cassette the sine did not land in DX. The music window landed in MX. On the ASU excerpt, energy is mostly in DX, which matches a speech-heavy opening. That is an energy observation, not an ear check.

## Pack

`phase-1/` is the ASU run. `phase-1/s0-signal/` is the S0 run. `decision` is null.
