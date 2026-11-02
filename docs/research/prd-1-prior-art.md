# PRD-1 prior art

> **Archive notice — 1 November 2026:** `beta-archive`. This survey supported the former audio/transient converter. The current Alpha compiler consumes supplied MIDI. See [MIDI compiler](../alpha/MIDI-COMPILER.md).

Research for [PRD-1](../prd/PRD-1-fizz-engine.md). Composer 2.5 passes, 30 October 2026.

Agents: [audio stack](4b28c5a1-3267-432d-b6e5-ffb46a40a1d3), [lab UI](c7cc2a5f-302a-4d98-9ac7-df4ef23a948b), [format and tempo math](a86a5b7a-d1a5-458f-ab2f-8d406011a941).

---

## 1. Do not rebuild

| Job | Use | License note |
|-----|-----|----------------|
| Demux | [ffmpeg](https://ffmpeg.org) | Build flags decide LGPL vs GPL |
| Onset strength | [librosa](https://github.com/librosa/librosa) `onset_detect` | ISC |
| Variable tempo beats | librosa `beat_track` with a per-frame `bpm` array ([tutorial](https://librosa.org/doc/latest/auto_tutorials/03-advanced/plot_dynamic_beat.html)) | ISC |
| Beat/downbeat (stronger) | [BeatNetLite](https://github.com/turbo/BeatNetLite) | Verify before shipping. Upstream [BeatNet](https://github.com/mjhydri/BeatNet) pulls madmom DBN weights |
| VAD | [Silero](https://github.com/snakers4/silero-vad) | MIT |
| Separation | [Demucs](https://github.com/facebookresearch/demucs) htdemucs | Code MIT. Official weights are research-use ([issue 327](https://github.com/facebookresearch/demucs/issues/327)) |
| Word times | [WhisperX](https://github.com/m-bain/whisperX) | BSD-2. Word ≠ syllable |
| Pitch | [torchcrepe](https://github.com/maxrmorrison/torchcrepe) | MIT |
| Sung notes (optional) | [Basic Pitch](https://github.com/spotify/basic-pitch) | Apache-2.0. Also a [JS port](https://github.com/spotify/basic-pitch-ts) |
| Cuts | [PySceneDetect](https://github.com/Breakthrough/PySceneDetect) | BSD-3 |
| Metrics | [mir_eval](https://github.com/craffel/mir_eval) | Onset and beat F-measure, per class |

### Named by the two-tape MVP

These were not in the original haul list. [MVP-SOLUTION.md](MVP-SOLUTION.md) is the spec that adds them. Stack A may run them as research. A product dependency still waits on the license note.

| Job | Use | License note |
|-----|-----|----------------|
| Cinematic separation | [BandIt v2](https://github.com/kwatcharasupat/bandit-v2) on [DnR v3](https://github.com/kwatcharasupat/divide-and-remaster-v3) | Code Apache-2.0. Weights and the dataset are CC BY-SA 4.0. A fine-tune is share-alike |
| Beats and downbeats | [Beat This!](https://github.com/CPJKU/beat_this) | MIT on code and published weights. Training-file licenses are separate |

### Skip as product dependencies

| Tool | Why |
|------|-----|
| [Essentia](https://github.com/MTG/essentia) | AGPL-3.0 |
| [aubio](https://github.com/aubio/aubio) | GPL-3.0 |
| [madmom](https://github.com/CPJKU/madmom) models | Code BSD, weights CC BY-NC-SA |
| [Open-Unmix](https://github.com/sigsep/open-unmix-pytorch) `umxl` weights | CC BY-NC-SA. Lighter than Demucs if we clear weights |
| Rhythm-game generators ([Mapperatorinator](https://github.com/OliBomby/Mapperatorinator), [audio2chart](https://github.com/3podi/audio2chart)) | They emit charts, not a typed tape |

### Optional later

| Tool | When |
|------|------|
| [allin1](https://github.com/mir-aidj/all-in-one) ([paper](https://arxiv.org/abs/2307.16425)) | Section labels, not v1 |
| [Montreal Forced Aligner](https://github.com/MontrealCorpusTools/Montreal-Forced-Aligner) | True syllables once a transcript exists |
| [fast-langdetect](https://github.com/LlmKira/fast-langdetect) | Density prior only |
| [Cascade](https://github.com/glebmatz/cascade) | Reference for grid snap, not a dependency |
| JDCNet / singing-voice detectors | Only if the sung-vs-spoken rule fails the gold set |

Speech syllable onsets are not what librosa is for. Generic flux hits plosives and misses vowel-initial syllables. v1 uses WhisperX word starts as the proxy and says so in `detector`.

---

## 2. Lab templates

Ranked for an inspection desk, not a game.

| Rank | Base | License | Use |
|------|------|---------|-----|
| 1 | [TimeCues Studio](https://github.com/sapirca/timecues-studio) ([arXiv:2609.10338](https://arxiv.org/abs/2609.10338)) | MIT | Detector rows under a waveform, accept/reject, A/B, JAMS export. Closest existing product |
| 2 | [Waveform Playlist](https://github.com/naomiaro/waveform-playlist) | MIT | React + TS DAW skeleton: waveform, spectrogram, beats, piano roll if we ever need it |
| 3 | [wavesurfer.js](https://github.com/katspaugh/wavesurfer.js) | BSD-3 | Fast embed. Regions = onsets. We build lanes around it |
| 4 | [Peaks.js](https://github.com/bbc/peaks.js) + [audiowaveform](https://github.com/bbc/audiowaveform) | LGPL-3 / GPL-3 | Long files. GPL on the CLI is a packaging problem |
| 5 | [Label Studio](https://github.com/HumanSignal/label-studio) | Apache-2.0 | Batch QA, not the desk |
| 6 | [Sonic Visualiser](https://www.sonicvisualiser.org/) | GPL-2 | Desktop reference only. Time Instants on a spectrogram |
| 7 | [BeatRoot](https://webspace.eecs.qmul.ac.uk/s.e.dixon/beatroot/) ([paper](https://webspace.eecs.qmul.ac.uk/s.e.dixon/pub/2007/jnmr07.pdf)) | GPL | Drag beats, re-track. Interaction reference |

Chart editors worth stealing **timing UX** from, not graphics: [ArrowVortex sync guide](https://arrowvortex.ddrnl.com/guide.html), [osu waveform offset](https://github.com/ppy/osu/pull/26136) (~2 ms visual target), [Quaver editor](https://quavergame.com/docs/editor/editor_functions).

Staff / piano roll is out of PRD-1. If a later PRD needs it: OpenSheetMusicDisplay (BSD-3), Waveform Playlist MIDI lane, [WaveRoll](https://github.com/crescent-stdio/wave-roll) for algo-vs-reference.

**Decision:** TimeCues is the interaction spec. `fizz-lab` is a new TS app on Waveform Playlist or wavesurfer, not a fork we have to carry, unless a spike shows TimeCues accepts an MP4 plus our `.fizz` in a week.

---

## 3. Format prior art

| Format | Steal |
|--------|--------|
| [JAMS](https://jams.readthedocs.io/en/stable/jams_structure.html) ([ISMIR 2014](https://archives.ismir.net/ismir2014/paper/000355.pdf)) | Multi-task annotations, confidence, no media bytes |
| [osu timing points](https://osu.ppy.sh/wiki/en/Client/File_formats/osu_%28file_format%29) | Milliseconds, piecewise BPM |
| [Quaver `.qua`](https://docs.rs/qua_format/latest/qua_format/) | YAML timing points, `StartTime` + `Bpm` |
| MIDI tempo meta | Piecewise µs/quarter; we store BPM instead of ticks |
| [Ableton warp markers](https://www.ableton.com/en/manual/audio-clips-tempo-and-warping/) | Optional later, not v1 |
| StepMania `#BPMS` | Beat-index. Wrong base for an MP4 companion |
| Audacity labels / Sonic Visualiser `.svl` | Point labels in seconds. Export target, not our schema |

`.fizz` is JAMS-shaped and osu-timed. The chart file (later) references `{content_hash, fizz_id, fizz_version}` and does not store detections.

---

## 4. Snap math shortlist

The single weighted-sum-plus-lambda objective below is **prior art, not the Fizz rule**. The controlling fit is two searches and a coverage toll: [FIZZ-TRANSIENT-THEORY.md](../prd/FIZZ-TRANSIENT-THEORY.md). These papers still supply the tempogram, the beat tracker, and the octave fold. They do not supply the veto.

| Stage | Method | Source |
|-------|--------|--------|
| Local tempo | Tempogram | [Grosche & Müller, ISMIR 2009](https://archives.ismir.net/ismir2009/paper/000007.pdf) |
| Octave errors | Cyclic tempogram | [ISMIR 2011 late-breaking](https://ismir2011.ismir.net/latebreaking/LB-11.pdf) |
| Beats, steady tempo | Dynamic programming | [Ellis, ISMIR 2007](https://www.ee.columbia.edu/~dpwe/pubs/Ellis07-beattrack.pdf) |
| Variable tempo | Two-pass DP | [Huang et al., ISMIR 2011](https://archives.ismir.net/ismir2011/paper/000068.pdf) |
| Meter + phase | Viterbi templates | [Peeters, EURASIP 2007](http://recherche.ircam.fr/anasyn/peeters/ARTICLES/Peeters_2007_Eurasip_Beat.pdf) |
| Tatum / tactus / bar | Comb filter + HMM | [Klapuri, IEEE TASLP 2006](https://ieeexplore.ieee.org/document/1561290) |
| Downbeats | RNN + DBN | [Böck et al., ISMIR 2016](https://www.cp.jku.at/research/papers/Boeck_etal_ISMIR_2016.pdf) |

v1 implements tempogram → beat phase → grid search of `(bpm, subdiv, phase)` with octave fold. It does not train a new beat network.

---

## 5. Research question, restated

How far does the composed stack get, per clip class, before a trained head is worth it?

Answer with mir_eval **per class** (speech, sung, music, mixed, edits). A single F-measure is not a decision.
