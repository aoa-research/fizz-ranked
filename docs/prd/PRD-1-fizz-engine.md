# PRD-1 — FizzEngine

> **Archive notice — 1 November 2026:** `beta-archive`. MP4/audio-to-transient conversion is no longer the MVP. The active compiler is [MIDI-to-Fizz](../alpha/MIDI-COMPILER.md).

**Fizz Transient Theory**  
**Status:** `beta-archive`; former research specification  
**Date:** 30 October 2026  
**Parent:** [THEORY_MVP_RESEARCH_SPEC.md](../../THEORY_MVP_RESEARCH_SPEC.md) §5 EventMap, §12 compiler  
**Research:** [prior art](../research/prd-1-prior-art.md)  
**Theory:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md)  
**Repos:** [REPOS.md](../REPOS.md)

This is the first engineering PRD. It specifies the converter and the inspection lab. It does not specify the playfield, scoring, rankings, or Creator Studio.

---

## 1. Job

Take an MP4 or audio file and write a **media-free event tape**: typed transients, confidence, optional pitch, and a tempo map.

```text
canonical MP4 / audio  →  FizzEngine  →  .fizz
                              ↑
                         Fizz Lab (see it)
```

`.fizz` is the on-disk **EventMap**. A later PRD compiles `.fizz` into a **FizzRankedChart** (hands, lanes, difficulty, windows). Those are different files and different repos.

The engine is the benchmark. If a human cannot trust the tape next to the video, nothing downstream is worth building.

---

## 2. What we do not build

Prior art already covers decode, onset strength, beat tracking, voice activity, separation, and monophonic pitch. See the stack table in the research note.

**Do not write** STFT, a beat tracker, a separator, or a VAD from classes.

**Do write:**

- a typed merge of those detectors onto one clock
- one meter owner, then a relation for every other tape
- accuracy modes (raw / musical / ultra) as outcomes of the commit, not as a search
- the veto layer in [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md): tactus, then subdivision, then per-event snap
- the `.fizz` schema, including the reconstruction check
- the lab that shows accepted and rejected hypotheses while the engine changes

Skip AGPL (Essentia) and GPL (aubio) as product dependencies. Treat Demucs official weights and madmom model weights as **research-only** until counsel clears them or we swap in a permissive alternative.

---

## 3. `.fizz` contract

JSON. No audio bytes, frames, thumbnails, lyrics, or stems inside the file.

Time base: **milliseconds from t = 0 of the canonical encode**. Not beat-index (that is StepMania). Not ticks (that is MIDI). Wall-clock ms matches osu, Quaver, and JAMS, and it stays aligned to the MP4.

```yaml
fizz_version: "1.0.0"
fizz_id: uuid
generator: { name, version, pipeline_id }

media:
  content_hash: { alg: sha256, value }
  duration_ms: int
  bind_version: "1"          # which encode rules the hash follows

tempo_map:
  origin_ms: 0               # first grid anchor
  segments:
    - t0_ms: 0
      bpm: 120.0
      meter: { beats: 4, beat_unit: 4 }
      source: music | speech | manual | snapped

accuracy:
  mode: raw | musical | ultra
  bpm_prior: [100, 135]      # soft prior, never a clamp
  grid_subdiv: 16
  snap_strength: 1.0         # 0 = raw stamps, 1 = full snap

streams:
  - id: vocal
    events:
      - t_ms: 1234.5
        type: speech_onset | sung_onset | music_beat | music_onset | edit_cut | mixed_unclear
        conf: 0.0..1.0
        pitch_hz: null
        pitch_midi: null
        detector: silero | whisperx | librosa | beatnet | pyscenedetect | fizz.snap
```

Ranked use later requires `content_hash` to match the served file. A mismatch is a preview, not a chart.

Schema **1.0.0** is this shell: raw `t_ms`, streams, one tempo caption, file-level snap strength. It is what the engine emits today. Schema **1.1** is the proof object in [ARCHETYPE-2](ARCHETYPE-2.md) and theory §5: per-event residual, per-event snap strength, rational address `n/k`, meter owner, relation, and a `proof` block of accepted and rejected hypotheses. A validator must rebuild `t_snap` and committed time from those fields and reject the file when the equality fails. The lab may draw a snap from 1.0. That drawing is not a ranked target.

Modes stay `raw | musical | ultra`. A file that snaps some events and refuses others is still `musical`; the refusal is `snap_strength: 0` on those events. `ultra` is the diagnostic tempo curve. It is not a second ranked grid.

The pulse that may become canonical is [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md). The running converter is still the mixed-onset search in [ARCHETYPE-1](ARCHETYPE-1.md).

---

## 4. Event types

A spike is not a note. The engine must label the job of the spike.

| Type | Meaning | Default stream |
|------|---------|----------------|
| `speech_onset` | Syllable or plosive attack | `vocal` |
| `sung_onset` | Melodic syllable; stable pitch | `vocal` |
| `music_beat` | Pulse / downbeat from a bed | `bed` |
| `music_onset` | Instrument hit off or on the grid | `bed` |
| `edit_cut` | Hard splice. Phrase mark, not a note | `edit` |
| `mixed_unclear` | Energy, low class confidence | `unclear` |

Language does not need a full phoneme model in v1. It changes the **prior** (denser consonants → more candidates). Sung vs spoken is a **rule** on the vocal stem: voicing stability + beat proximity + optional pitch. No maintained OSS “sung vs spoken” library is good enough to depend on.

**Music under talking** is two tapes and one owner of the bar. The meter is fit on the owner. The other tape is tested against it and comes back locked, a named ratio, or independent. See theory §4 Test G.

The first split on the test encode is not Demucs. [ARCHETYPE-2](ARCHETYPE-2.md) uses librosa HPSS as an unproved owner probe: percussive onsets may vote, harmonic onsets take the relation test. Demucs and a syllable aligner stay later, after that proof tape has been looked at.

---

## 5. Grid, meter, contract

Controlling write-up: [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md).

The symmetry math runs on one meter tape, then asks every other tape how it sits on that meter. It does not search BPM on the mixed clip. Speech onsets do not vote for the tactus.

Three stored objects. The third recomputes from the first two.

| Object | What it is |
|--------|------------|
| Tape | Raw point process per stream. `t_raw` never moves. |
| Meter | Piecewise BPM, meter, phase. Beat position continuous across a change. |
| Note contract | `t' = t_raw + s (t_snap - t_raw)`, plus the rational address and the residual. |

`s = 0` keeps the performance. `s = 1` commits the metronome. Legend lowers `s` or brings in a second tape. It does not invent a BPM per bar.

Meter fit uses beat-class events on the owning stream only, density-invariant (weighted mean or median), `k = 1`. Subdivision is a second search on the tape being charted: coarsest `k` whose coverage is within a tuplet toll of the best, inside a snap budget `θ` of about 10–15 ms. Events past `θ` stay raw. A null `k` leaves conversational speech ungridded.

Phase is free at file start and after `edit_cut` only, and only inside a window around a beat tracker. Octave aliases compete once. The 100–135 band names the tactus after a grid has won. It does not create the grid.

Schema `1.0.0` is the tape plus one tempo caption. The running engine writes that and nothing else. Schema `1.1` is specified in [ARCHETYPE-2](ARCHETYPE-2.md) and is the first version that can carry the proof object. Until that file exists, the lab's snapped toggle is a diagnostic view, not a ranked target. The pass rule for the first real tape is theory §9: simpler caption, coverage and residual scored on the owner events only, and a prior that does not sit inside the loss.

---

## 6. Pipeline

**Runtime today.** `fizz convert` decodes with ffmpeg, runs one librosa onset pass, and writes schema 1.0 through `fizz.pulse.v1`. That search is the negative control. It is not the product path below and it is not the proof test.

**Archetype 2, the current calibration build.** ffmpeg → one PCM load → librosa HPSS → owner test on the percussive tape → tactus at `k = 1` → coverage subdivision → per-event commit → relation on the harmonic tape → schema 1.1. Beat phase comes from `librosa.beat.beat_track` on the owner envelope. No Demucs, no Whisper, no second tempo segment. Same pinned profile on the same machine → byte-identical `.fizz`. That identity is a pin on this perception prototype. It is not a guarantee that another backend would hear the same events, and HPSS labels are hypotheses, not resolved generators. The contracts in `fizz_engine.contracts` refuse to compile those hypotheses into a typed tape.

**Two-tape rebuild.** [MVP-SOLUTION.md](../research/MVP-SOLUTION.md) is the perception plan for Archetype 3: cinematic dialogue, music, and effects, then Beat This on the music stem and stressed syllables on dialogue. HPSS and the generic onset picker stay controls. The table below is the older corpus list, not that plan.

**Later stack**, after the proof tape has been looked at. Not the current converter.

| Stage | Use | Tier |
|-------|-----|------|
| Decode | ffmpeg → PCM, optional video | hard |
| Demix | Demucs htdemucs → vocals / drums / other | research-only weights; not Archetype 2 |
| Speech regions | Silero VAD on vocals | after a human has seen the HPSS lanes |
| Speech times | WhisperX words as syllable proxy | after a human has seen the HPSS lanes |
| Beats | BeatNetLite **or** librosa `beat_track` | hard as a phase proposal, not as the caption |
| Tempo segments | Fizz Test F. A split must clear the toll | not in Archetype 2 |
| Music onsets | librosa onset on the owner stem | hard |
| Sung vs spoken | Fizz rules + torchcrepe on vocals | later |
| Pitch | torchcrepe; Basic Pitch optional for sung notes | optional |
| Cuts | PySceneDetect | optional, and the only extra phase reset |
| Structure | allin1 | optional, not v1 |
| Fusion | **FizzEngine** proof layer | hard, ours |

Two entry profiles, once the later stack exists:

- **music-only:** ffmpeg → onsets + beats → Fizz veto → `.fizz`. No Demucs, no Whisper.
- **speech + music:** add a cleared demix, VAD, word times, then the same owner and relation tests. The demix does not replace the veto.

---

## 7. Fizz Lab

An inspection desk. Not the game. Logic / FL energy means **time ruler, lanes, zoom, scrub**. Not a playfield.

**Fork target if we want the desk fast:** [TimeCues Studio](https://github.com/sapirca/timecues-studio) (MIT). It already stacks detector rows under a waveform, accept/reject, and A/B scoring.

**Own-the-UI target:** [Waveform Playlist](https://github.com/naomiaro/waveform-playlist) (MIT, React + TS) or a thin shell on [wavesurfer.js](https://github.com/katspaugh/wavesurfer.js) (BSD-3) regions + spectrogram.

Desktop reference only, do not embed: [Sonic Visualiser](https://www.sonicvisualiser.org/) (GPL). Interaction model: spectrogram behind, time-instants in front, drag a beat, re-run.

### Panels

```text
Transport: play  rate  loop  timecode  snap mode
├─ video (muted; clock follows audio)
├─ waveform
├─ spectrogram (linked zoom)
├─ lanes: vocal | bed | edit | unclear | ghost (algo A vs B)
└─ tempo map (segment BPM)
Inspector: t_ms, residual, snap strength, address, type, conf, detector, owner, relation
```

One `currentTime` drives video, audio, and every canvas. How a hit meets that line, how each lane's volume works, and what the ding preset is, are [LAB-AUDITION.md](LAB-AUDITION.md).

**Data the lab must show while we build the engine:**

- raw stamps vs committed stamps, taken from stored residual and `snap_strength` once the file is 1.1
- which detector fired
- which stream owns the meter, and the other stream's relation
- the accepted BPM and subdivision, plus the rejected octave names and coverage rows
- confidence, and `mixed_unclear` as a review queue

The desk that exists today is the 1.0 toggle: one lane, snap recomputed in the browser. Archetype 2 adds the second lane and the proof panel. Accept/reject for a gold set comes after that tape can be refused on screen.

Human accept/reject exports a gold JSON the engine can score with [mir_eval](https://github.com/craffel/mir_eval) onset/beat metrics.

v1 lab does **not** need a piano roll or a staff. Those belong to the chart compiler. Instants on a waveform are the job.

---

## 8. Repos

Not one monorepo. This directory (`fizz-ranked`) holds product, legal, and PRDs.

| Repo | Owns |
|------|------|
| `fizz-format` | `.fizz` schema, JSON Schema, examples, validator spec |
| `fizz-engine` | Python converter CLI: file in, `.fizz` out |
| `fizz-lab` | TS/React inspection desk. Reads `.fizz` + media. No detection code |
| `fizz-ranked` | This PRD, the game spec, legal |

The lab calls the engine over a CLI or a local HTTP job. It does not import Demucs.

Layout and init notes: [REPOS.md](../REPOS.md).

---

## 9. Gold set and exit

20–40 clips, hand-labeled in the lab:

| Class | Why |
|-------|-----|
| speech only | syllable proxy |
| sung monophonic | pitch + onset |
| music only | beats |
| music under talk | dual stream |
| hard edits | cuts are not notes |
| fast pitched-up mashup | prior band must be allowed to fail open |

**Exit**

1. CLI: `fizz convert input.mp4 -o out.fizz`. Mode is written by the commit step. It is not a flag that forces musical.
2. Validator accepts the file and, from schema 1.1 on, rebuilds every addressed event. Hash matches the input.
3. Lab loads both and shows the owner, the other tape's relation, and the rejected hypotheses.
4. On the gold set, onset F-measure is reported per class. No single blended score.
5. Written decision: **compose-from-OSS is enough** or **this class needs a trained head**, with the failing clips named.

Custom training is out of scope until that decision names a class OSS cannot label.

---

## 10. Out of scope

Hands, lanes, difficulty, judgement windows, ranked scores, TikTok, the game UI, studio publishing, lyric storage inside `.fizz`.

---

## 11. Decisions locked here

1. `.fizz` is the transient protocol. The chart is a later file.
2. Milliseconds, piecewise tempo, multi-stream events.
3. 100–135 BPM is a soft name for a grid class that has already won. It is not a term in the loss.
4. v1 speech timing is word onsets, not phonemes.
5. Dual stream is required for the speech+music profile, not for the music-only profile.
6. Lab is an engineering desk. TimeCues is the UX reference. Waveform Playlist or wavesurfer is the web base.
7. GPL/AGPL libraries are not product dependencies.
