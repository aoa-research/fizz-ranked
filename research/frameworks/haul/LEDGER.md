# Tape 1 local ledger

> **Archive notice — 1 November 2026:** `beta-archive`. This detector ledger is preserved for future authoring research and is not an Alpha dependency.

**Date:** 30 October 2026  
**Clip:** `v15044gf0000dbhbbt7og65nf0rvfm8g.mov`  
**Media hash:** `sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2`  
**Profile:** `tape-1-local`. No Hugging Face download, no GPU, no rented machine.  
**Wav:** `research/frameworks/haul/audio/mix-22050.wav` (mono 22050 Hz, gitignored). The movie was not copied into the repo.

No row is the stack. Cloud rows stay blocked.

| Row | Status | What came back |
|---|---|---|
| R01 librosa onset on the mix | ran | 594 `music_onset` events. Caption stored beside them: 215.332 BPM, origin 11.610 ms. Negative control. `R01-librosa-onset.json` |
| R02 librosa HPSS | ran | 586 percussive events, stem `music`. 604 harmonic events, stem `mixture`, not speech. `R02-librosa-hpss.json` |
| R03 Silero VAD on the mix | ran | 26 regions. First start 130 ms, last start 98530 ms. Union of region lengths 73720 ms. `R03-silero.json` |
| R04 faster-whisper tiny on the mix | ran | 226 words, cached tiny weights, offline. Speech-shaped draft across the file. Not a 12 ms snap and not a transcript for the aligner. `R04-faster-whisper-tiny.json` |
| R05 torchcrepe tiny on the mix | ran | `hz > 0` marks every frame voiced (median 266 Hz) and does not segment. Periodicity p50 is about `7.6e-5`. The library hysteresis gate (0.19 / 0.31) keeps 44 frames, 0.4% of the file, in two blips near 30.2 s around 1770–1910 Hz. Not a sung line. `R05-torchcrepe-tiny.json` |
| R06 basic-pitch on the mix | ran | 85 notes. Durations 129–860 ms, median 174 ms. Common MIDI 69, 71, 60, 70. Stem `mixture`. Not labeled sung. `R06-basic-pitch.json` |
| R07 PySceneDetect content | ran | 25 cut candidates. `R07-pyscenedetect.json` |
| R07b adaptive | ran | 19 cut candidates. Same tool, other default detector. `R07b-pyscenedetect-adaptive.json` |
| R07c threshold | ran | 0 cuts. `R07c-pyscenedetect-threshold.json` |
| R08 meter on HPSS bed | ran | Beat residual **116.55 ms**, E at k=1 **87.48 ms**, 226 voters, gate 40 ms, result **refused**, warning `no_grid_tactus_residual`. Scored caption 162.874 BPM was not shipped. `R08-meter-on-hpss-bed.json` |
| R09–R13 larger Whisper, WhisperX, BeatNet, madmom | blocked | `no_gpu` or weights not local. Not started |
| R14 aubio | refused | `install_failed`. GPL research row. `R14-aubio.json` |
| R15 Essentia | ran | 387 onsets. Tempo estimate 135.601 BPM. AGPL-3.0, research measurement, not a ship candidate. `R15-essentia.json` |
| R16 Open-Unmix | ran on CPU after this table was first written | See the layer rerun below. umxl. Meter still refused |
| R17 allin1 | blocked | `no_gpu` |
| R18 fast-langdetect | refused | `audio_unsupported`. The library takes text, not audio. `R18-fast-langdetect.json` |
| R19 singing-voice detector | not_started | Waits on a vocal stem. Local pitch and notes already disagree with each other; that is not this row |
| R20–R27 separators | blocked | `no_gpu`. SAM rows also `hf_access_denied` until C1 exists |
| R28–R36 chains and per-stem meter | blocked | Parents do not exist |
| R37 aligner | refused | `no_transcript` |
| R38 sung aligner | refused | `no_lyric` |

Exhibit hashes were not rewritten. `out/archetype-2.fizz` and `out/archetype-3.fizz` were read only.

## What this baseline can support

The mix is speech-heavy to the tools that were built for speech: Silero covers about 74 s of 105 s, and Whisper tiny returns a spoken draft. The picture has many hard cuts under the content detector and none under the threshold detector. Pitched notes exist as 85 short basic-pitch events. CREPE tiny does not find a sung pitch track. The frozen meter on the HPSS bed still refuses, residual 116.55 ms.

Essentia’s 135.6 BPM, the refused 162.9 caption, and the archetype-1 215.3 caption are three numbers from three different inputs. None of them is a chosen tactus.

## Layer rerun

Open-Unmix `umxl` on CPU, weights from Zenodo, code MIT, weights CC BY-NC-SA. Four stems plus `mix - (vocals+drums+bass+other)`. No louder-stem rule: a quiet layer is kept. This model has no ambient class. The residual is reconstruction leftover, 0.5% of mix energy, not a room track.

Energy fraction of the mix: vocals **0.81**, bass 0.085, other 0.026, drums **0.010**, residual 0.005.

Loud frames, same absolute gate (frame RMS above 5% of the mix’s 95th percentile): vocals 69%, music sum (drums+bass+other) 28%, drums 5.3%, residual 3.9%, other 2.8%, bass 0.5%. Vocal and music are both loud on **14%** of frames. Vocal and drums, **2.5%**. They do happen together. The vocal is what is loud.

| Layer | Librosa onsets | Silero | Whisper tiny | basic-pitch | Meter beat residual |
|---|---|---|---|---|---|
| vocals | 537 | 28 regions, 72272 ms | 217 words, the spoken draft | 77 notes | 121.3 ms, refused, scored 161.5 BPM |
| drums | 576 | 0 | 30 words, a repeated loop, not the dialogue | 80 notes | 178.2 ms, refused, 16 voters, scored 163.3 BPM |
| bass | 570 | 1 region, 700 ms | not run | 98 notes | |
| other | 595 | 1 region, 444 ms | 2 words | 149 notes | |
| residual | 606 | 2 regions, 1240 ms | 33 words, not the dialogue | | |
| music sum | 591 | 1 region, 828 ms | | | 175.2 ms, refused, scored 163.1 BPM |

torchcrepe tiny on the vocal layer, library hysteresis gate: 5 runs, 2.6% of frames. The long ones are 40960–42160 ms near 440 Hz and 53760–54570 ms near 501 Hz. Periodicity p50 is still ~0.00013. Not a sung line.

Files: `research/frameworks/haul/stems/`, `research/frameworks/haul/layers/`. The mix probes above were not overwritten. Exhibit `.fizz` files were not overwritten.

Taking the vocal off the mix did not produce a bed the frozen meter will ship. The drum residual got worse, not better. Onset counts stay near 550 on every layer, including the residual, so a peak picker on a quiet stem is not a hit list.
