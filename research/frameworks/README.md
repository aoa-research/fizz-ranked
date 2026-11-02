# Framework bake-off

> **Archive notice — 1 November 2026:** `beta-archive`. All experiments beneath this directory are frozen and excluded from the MIDI-driven V1 Alpha dependency graph. See [the archive index](../../docs/beta/README.md).

Isolated research stacks for [BUILD-ENGINE-ALGO.md](../../docs/prd/BUILD-ENGINE-ALGO.md). Nothing here is imported by `fizz-engine`.

This Mac is an Apple M2 with 8 GB of RAM and little free disk. Weight files that need more than that are pinned in `separation/NOTES.md` and are not downloaded here.

| Directory | Lane | What gets installed on this machine |
|---|---|---|
| `speech/` | EN-TYPE | Silero VAD, faster-whisper tiny |
| `music/` | EN-TYPE | torchcrepe, basic-pitch |
| `cuts-metrics/` | EN-CUT, EN-GOLD | PySceneDetect, mir_eval |
| `separation/` | EN-SEP | Notes and pins only. SAM Audio, AudioSep, Demucs weights wait for a larger machine |
| `archetype-3/` | EN-SEP witness | BandIt bracket, fixture, CUDA worker. [ARCHETYPE-3-BANDIT-WITNESS.md](../../docs/prd/ARCHETYPE-3-BANDIT-WITNESS.md) |
| `harness/` | all | The shared probe result shape the bake-off will score |

Each stack owns its `.venv`. Do not install into `fizz-engine/.venv`. Do not commit weights. The test movie is read in place only by the [Tape 1 haul](../../docs/research/TAPE-1.md). That haul does not pick a winner.
