# Archetype 1 — first tape

> **Archive notice — 1 November 2026:** `beta-archive`. Former automated-authoring experiment; not part of [V1 Alpha](../alpha/README.md).

Dummy encode, not a chart.

| | |
|---|---|
| File | `/Users/gallagher/Downloads/v15044gf0000dbhbbt7og65nf0rvfm8g.mov` |
| Hash | `54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2` |
| Duration | 105380 ms (1:45.38) |
| Picture | 480×854 H.264 Baseline, 29 fps |
| Audio | AAC LC, 44100 Hz, stereo |
| Binding fixture | `fizz-format/fixtures/v15044gf0000dbhbbt7og65nf0rvfm8g.fizz` |

The fixture is a valid `.fizz` with empty streams and a manual 120 BPM segment. It proves the contract. It is not a detection.

The movie stays in Downloads. No repo stores the bytes.

This pass is a **reduced meter fit**. Every librosa onset is written on `bed` and treated as the owning tape, so the lab can see one grid. That is not the theory. Speech must not vote for the tactus once a second stream exists. Relation tests, the null grid, per-event residuals, and the note contract are specified in [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md). Schema `1.0.0` cannot store them yet. The lab's snapped toggle is a view, not a ranked target.

## Done when

`fizz-engine` writes a new `.fizz` for this hash using librosa onsets and one global pulse. `fizz-lab` opens the `.mov` and that file and toggles raw versus snapped. Same command twice, same tape.

## Order

### fizz-format — protocol

- [x] Schema `1.0.0`. Streams are `vocal`, `bed`, `edit`, `unclear`.
- [x] Binding fixture for this encode. Empty events.
- [x] Time math: beat length, nearest grid line, snap blend.
- [x] Validator runs in CI-less local check (`jsonschema`).
- [x] TypeScript check of the same fixture (`ajv`) so the lab and the engine share one schema file.
- [ ] Canonical JSON rules for `self_hash` (sorted keys, exclude the hash field). Not required to draw the first tape.

### fizz-engine — first listener

Packages: `ffmpeg` on PATH, `numpy`, `soundfile`, `librosa`. Nothing else.

- [x] Package layout and CLI `fizz convert <mov> -o <fizz>`.
- [x] Decode this `.mov` to PCM. Do not commit the WAV.
- [x] Onset strength + peak pick. Write `bed` events, type `music_onset`, detector `librosa.onset`. Confidence from peak height, scaled to 0–1.
- [x] One pulse for the whole file. Search phase, BPM, subdivision. Prior `[100, 135]`, also half and double. Penalty for leaving the prior and for subdivisions other than 2 or 4. Use `fizz_format.time`.
- [x] Emit `accuracy.mode = raw` with `snap_strength` 0. Raw `t_ms` is the observation.
- [x] `media.content_hash` equals the sha256 above. `duration_ms` 105380.
- [x] Two runs, `out/run-a.fizz` and `out/run-b.fizz`, byte-identical.

Result of that search: **594** onsets, BPM **215.33**, subdivision **8**. That is the negative control in theory §9. Archetype 2 scores a new caption against it on the owner events only. A BPM inside 100–135 is not, by itself, a better tape.

Leave this pulse in place as `fizz.pulse.v1`. Do not retune it. The next protocol is [ARCHETYPE-2](ARCHETYPE-2.md).

### fizz-lab — first desk

Packages: Vite, React, TypeScript, `wavesurfer.js` (Regions + Timeline).

- [x] App opens a local file URL for the `.mov` and the engine `.fizz`.
- [x] One transport. Waveform plus a marker lane.
- [x] Toggle raw / snapped. Snapped is computed in the lab. It does not re-detect.
- [x] Inspector: `t_ms`, type, conf, detector.

No piano roll. No staff. Accept/reject is the step after the toggle is trustworthy.

### fizz-ranked

- [x] This todo.
- [x] Point PRD-1 stream names at `vocal` / `bed` / `edit` / `unclear`.
- No engine import. No copy of the `.mov`.

## After this clip looks honest

Only then: vocal versus bed on a second clip, syllable recall, gold labels, `mir_eval`.
