# FizzRanked MVP V1 Alpha

**Status:** `historical`; superseded 2 November 2026 by [PRD-PLATFORM-MVP.md](PRD-PLATFORM-MVP.md)  
**Date:** 1 November 2026  
**Formerly owned:** local-only product boundary and play-runtime sketch  
**Reads with:** [MIDI compiler](MIDI-COMPILER.md), [Fizz annotation](FIZZ-ANNOTATION.md), [implementation plan](IMPLEMENTATION-PLAN.md)

## 1. Product claim

FizzRanked Alpha proves one thing:

> A pre-authored MIDI performance can make a matching video feel legible, musical, and fun when its notes are converted into a small number of horizontal playable lanes.

Alpha does not prove that arbitrary video can be understood automatically. It does not create music, infer MIDI, or discover transients. It proves the game and authoring boundary before investing in automated authoring.

```text
rights-clean video + matching Standard MIDI File
                         |
                  inspect and map
                         |
             deterministic Fizz compiler
                         |
              immutable Fizz annotation
                         |
            synchronized horizontal player
```

## 2. Alpha user and job

The Alpha user is an internal author, founder, musician, or trusted collaborator with:

- a video file;
- a Standard MIDI File intended for the same performance;
- enough musical knowledge to choose which MIDI parts should become one to five playable lanes.

Their job is:

1. create a project;
2. import the video and MIDI;
3. see the MIDI's tracks, tempo, meter, bars, and notes;
4. map selected material onto lanes;
5. adjust one constant synchronization offset if needed;
6. compile and inspect Fizz annotation;
7. play the horizontal tape over the video;
8. decide whether the experience is worth continuing.

This is a private Alpha workflow. It does not need consumer onboarding, public upload, social feeds, payments, rankings, or autonomous publishing.

## 3. Inputs and assumptions

### Required inputs

| Input | Alpha requirement |
|---|---|
| Video | Local, rights-clean file with readable duration and playable browser codec |
| MIDI | Standard MIDI File format 0 or 1, PPQ timing division |
| Mapping | One to five lanes, each with an explicit source selector |
| Sync | Constant signed `videoOffsetMs`, default `0` |

### Trust boundary

Alpha trusts MIDI as the musical source of truth. It does not compare MIDI notes with the audio to prove they match.

The author is responsible for supplying a MIDI file that represents the video. The application exposes enough timing and preview information for a person to notice a bad pairing.

### Duration is not synchronization

Similar duration is only a useful warning check. A MIDI may include pickup notes, count-in measures, or leading silence. Therefore Alpha supports a constant offset:

```text
videoTimeMs = midiTimeMs + videoOffsetMs
```

Alpha does not time-stretch, beat-warp, or elastically align either source. If a constant offset cannot align the pair, the pair is rejected for Alpha or corrected outside FizzRanked.

## 4. Scope

### Included

- local project creation;
- video metadata and playback;
- MIDI import and inspection;
- tempo and time-signature maps;
- derived bars and beats;
- track, channel, pitch, velocity, onset, and duration inspection;
- manual mapping into one to five lanes;
- deterministic target grouping for simultaneous notes;
- one constant synchronization offset;
- compiled and versioned Fizz annotation;
- a horizontal tape synchronized to the video;
- keyboard lane input;
- optional device-input adapter after keyboard play works;
- local playtest scoring and result inspection;
- export of annotation JSON and a project manifest.

### Explicitly excluded

- audio source separation;
- ASR, syllable detection, onset detection, beat tracking, or computer vision;
- ML inference, model hosting, training, rented GPUs, or Hugging Face runtime;
- turning arbitrary media into MIDI;
- changing the video's playback rate;
- per-bar or per-note time warping;
- a full piano-roll editor or DAW;
- synthesizers, plugins, recording, mixing, or audio export;
- automatic difficulty generation;
- final ranked scoring, Elo, anti-cheat, multiplayer, feeds, or monetization;
- public media ingestion and publishing.

The archived Beta program covers some excluded questions. It is not an Alpha dependency.

## 5. Application map

Alpha is one modular application with two modes sharing one compiled artifact.

```text
AUTHOR MODE                                  PLAY MODE

Projects
  -> Import
  -> MIDI Inspector
  -> Lane Mapper
  -> Sync Preview
  -> Compile Revision  ---- Fizz annotation ---->  Load
                                                -> Countdown
                                                -> Horizontal tape
                                                -> Local result
```

Suggested routes are descriptive, not a required framework choice:

| Route | Surface |
|---|---|
| `/projects` | Project list and new-project action |
| `/projects/:id/import` | Video and MIDI import |
| `/projects/:id/edit` | MIDI inspector, mapping, and synchronization |
| `/projects/:id/revisions/:revisionId` | Compiled annotation inspector |
| `/play/:revisionId` | Playtest runtime |
| `/runs/:runId` | Local result and event diagnostics |

## 6. Surface specification

### 6.1 Projects

Purpose: enter or resume an Alpha fixture without content-platform machinery.

Required elements:

- project name;
- video and MIDI filenames;
- last compiled revision;
- validation state: `needs_assets`, `needs_mapping`, `ready_to_compile`, `compiled`, or `invalid`;
- actions: open, duplicate mapping, or create project.

Deletion is deliberately unspecified until persistence is implemented safely. Alpha may retain all projects.

### 6.2 Import

The import screen has two drop zones: video and MIDI.

After validation it shows:

| Video | MIDI |
|---|---|
| filename | filename |
| byte hash | byte hash |
| duration | format 0 or 1 |
| dimensions | PPQ |
| codec/container | track count |
| audio present | musical duration |
| browser playable | tempo/meter event counts |

The screen reports, but does not pretend to repair:

- unsupported MIDI format or SMPTE timing;
- malformed note pairs;
- conflicting tempo or meter events;
- browser-incompatible video;
- material duration disagreement;
- MIDI notes beyond the video boundary.

Successful import proceeds to the editor. Import never triggers media analysis.

### 6.3 MIDI mapping editor

This is the primary Alpha surface. It should feel like a tiny arrangement desk, not a production DAW.

```text
+--------------------------------------------------------------------+
| Project | video 00:18.420 | MIDI 00:18.390 | Compile | Playtest    |
+----------------------+---------------------------------------------+
| Video preview        | Musical timeline                            |
|                      | bars / beats / playhead                     |
| [play/pause/seek]    | Lane 1  --[note]---[note]------[hold]--     |
|                      | Lane 2  -----[note]------[note]---------     |
+----------------------+---------------------------------------------+
| MIDI sources         | Selection inspector                         |
| Track 1 Piano        | source track/channel/pitch/velocity         |
| Track 2 Bass         | tick, bar:beat, MIDI time, video time       |
| Track 3 Drums        | lane, target group, compile warnings        |
+----------------------+---------------------------------------------+
| Sync: offset -120 ms | density | zoom | bar/beat grid on/off       |
+--------------------------------------------------------------------+
```

Required editor operations:

- play, pause, seek, and loop a short region;
- zoom and horizontally scroll the musical timeline;
- show bar and beat rulers derived from MIDI;
- mute or hide MIDI source tracks visually;
- create one to five lanes;
- name and color each lane;
- assign a MIDI track/channel selector to a lane;
- optionally constrain a selector by pitch range and minimum velocity;
- reorder lanes;
- set `videoOffsetMs` by numeric entry and small nudge buttons;
- inspect any source note and its prospective compiled target;
- see unassigned, excluded, and out-of-range counts;
- compile only when the mapping is structurally valid.

The editor may play the video's own audio. Synthesizing the MIDI is optional and not an Alpha gate.

### 6.4 Compile revision inspector

Compilation creates an immutable revision; editing afterward creates another revision.

The inspector shows:

- input hashes and compiler version;
- mapping and sync settings;
- lane and target counts;
- tempo, meter, bar, and beat counts;
- warnings and excluded-note counts;
- canonical annotation hash;
- raw JSON view and download;
- actions: return to edit or play this revision.

It must be possible to point at a rendered target and answer:

> Which MIDI note, track, tick, tempo segment, mapping rule, and synchronization offset produced this target?

### 6.5 Horizontal player

The player is visually simple:

- video occupies the main background or upper panel;
- one to five fixed horizontal lanes are overlaid or placed directly below it;
- future targets travel horizontally toward one hit line;
- bar lines and emphasized downbeats provide phrase structure;
- each target retains the lane's color;
- held MIDI notes may render with length, but Alpha judges the onset only;
- simultaneous notes on one lane appear as one grouped target with a chord/pitch-count mark;
- an optional debug overlay shows media time, next target time, and clock error.

The author chooses lane keys before play. Sensible defaults are derived from lane count, but key binding is presentation state and does not change annotation identity.

### 6.6 Result

The result is an Alpha diagnostic, not a competitive record.

Show:

- total targets, hits, and misses;
- judgement counts;
- mean signed error and mean absolute error;
- per-lane result;
- an event list with expected time, input time, and delta;
- replay action using the same compiled revision.

Store the compiled revision hash with every run. A result without that hash is invalid.

## 7. Authoring state machine

```text
EMPTY
  -> ASSETS_IMPORTED
  -> MAPPING_VALID
  -> COMPILED
  -> PLAYTESTED

ASSETS_IMPORTED -- invalid asset -----------------> INVALID
MAPPING_VALID   -- mapping or sync changed --------> ASSETS_IMPORTED
COMPILED        -- mapping or sync changed --------> ASSETS_IMPORTED
COMPILED        -- create immutable revision ------> COMPILED
```

Changing a source file, mapping selector, lane order, grouping rule, sync offset, or compiler version requires a new compile revision. It never mutates an existing revision.

## 8. Runtime architecture

### 8.1 Shape

A modular monolith is the correct Alpha architecture.

```text
Browser UI
  |- project/import views
  |- MIDI mapping editor
  |- annotation inspector
  `- play runtime
          |
Local application service
  |- asset metadata
  |- MIDI parser and compiler
  |- annotation validator
  `- project/revision/run persistence
          |
SQLite + local asset directory
```

There is no asynchronous worker requirement. MIDI compilation should complete synchronously for an Alpha-sized file. A job abstraction may be introduced later without changing the compiler contract.

### 8.2 Modules

| Module | Responsibility | Must not do |
|---|---|---|
| Asset | hash files, read metadata, bind paths | infer content |
| MIDI inspect | parse source into normalized intermediate representation | choose game lanes |
| Mapping | validate author selectors | rewrite MIDI timing |
| Compiler | produce deterministic Fizz annotation | access UI state implicitly |
| Validator | recompute invariants and hash | repair invalid files silently |
| Editor | expose source and mapping decisions | become a full DAW |
| Player | render and judge a frozen revision | parse MIDI or recompile |
| Persistence | store projects, revisions, and runs | store media bytes inside database rows |

### 8.3 Persistence

Minimum logical records:

| Record | Key fields |
|---|---|
| `projects` | id, name, status, created/updated time |
| `assets` | id, project id, kind, path/object key, SHA-256, byte size, metadata |
| `midi_imports` | id, MIDI asset id, parser version, normalized inspection JSON, warnings |
| `drafts` | project id, source asset ids, offset, lane mapping JSON, revision counter |
| `compile_revisions` | id, project id, input fingerprint, compiler version, annotation JSON/path, annotation hash, warnings |
| `play_runs` | id, revision id/hash, ruleset, calibration, inputs, judgements, summary |

Raw video and MIDI files live in an asset directory or object store, not as database blobs. SQLite is enough for local Alpha. Database choice is not part of the annotation contract.

### 8.4 Local service boundary

The UI needs operations equivalent to:

```text
createProject(name)
attachVideo(projectId, file)
attachMidi(projectId, file)
inspectMidi(projectId)
saveDraft(projectId, mapping, videoOffsetMs)
compileDraft(projectId) -> compileRevision
getAnnotation(revisionId)
validateAnnotation(revisionId)
recordPlayRun(revisionId, inputs, judgements)
```

Whether these are local function calls or HTTP endpoints is an implementation choice. Their inputs and outputs must be explicit; the compiler may not read hidden editor state.

## 9. Player clock and rendering

### Clock authority

The playing video is the media-clock authority. The player samples its media time and maintains a monotonic high-resolution runtime estimate between samples. `Date.now()` and CSS position are never scoring clocks.

On play, pause, seek, visibility change, or buffering, the runtime resynchronizes its estimate to the media element. Inputs are converted into the same media-time coordinate before judgement.

### Horizontal position

For playhead time `nowMs`, target time `targetMs`, hit-line coordinate `hitX`, and configured horizontal speed `pixelsPerMs`:

```text
x = hitX + (targetMs - nowMs) * pixelsPerMs
```

That is presentation only. Judgement compares timestamps, not `x` positions.

### Alpha judgement

Alpha uses one onset judgement per target group. A lane input claims the nearest unjudged target on that lane when it falls inside the ruleset's outer window.

Initial diagnostic defaults may be:

| Judgement | Absolute delta |
|---|---:|
| perfect | <= 50 ms |
| good | <= 100 ms |
| hit | <= 150 ms |
| miss | no matching input by +150 ms |

These are playtest constants, not validated competitive rules. They live in a versioned runtime ruleset and may change without recompiling annotation.

## 10. Determinism and identity

A compile input fingerprint contains:

- exact video SHA-256 and duration;
- exact MIDI SHA-256;
- normalized mapping;
- sync offset;
- compiler version;
- annotation schema version;
- grouping and filtering policy versions.

The same fingerprint must produce byte-identical canonical annotation. A changed fingerprint produces a different revision and annotation hash.

Player presentation—zoom, colors, travel speed, key bindings—does not change annotation identity. Changes to which targets exist or when they occur do.

## 11. Failure behavior

Alpha fails visibly. It never substitutes analysis or guesses around malformed sources.

| Failure | Behavior |
|---|---|
| Unsupported MIDI division or format | reject import with exact reason |
| Conflicting global tempo/meter at same tick | reject compile; show events |
| Dangling note event | normalize only under the documented recovery rule and emit warning |
| No assigned notes | block compile |
| More than five lanes | block compile |
| One note selected by multiple lanes | block compile |
| Target outside video time | exclude with explicit count and warning |
| Material video/MIDI duration mismatch | warn; author may inspect, but Alpha fixture exit requires a clean pair |
| Invalid annotation hash or invariant | refuse play |
| Video buffer/seek during play | suspend judgement until clock is stable |

## 12. Alpha success criteria

Alpha succeeds when one rights-clean fixture can complete this loop without manual JSON editing:

1. import its video and matching MIDI;
2. see correct tempo, meter, bars, tracks, and notes;
3. map one to three useful parts into lanes, with support proven up to five;
4. align the pair with a constant offset;
5. compile the same inputs twice to byte-identical annotation;
6. inspect the provenance of any rendered target;
7. play the full video with stable visual synchronization;
8. replay and obtain an event-by-event diagnostic result;
9. have a human answer whether the tape feels connected to the video and fun enough to iterate.

The most important Alpha measurement is not model accuracy. It is whether a known-correct musical tape creates a compelling game.

## 13. Decision after Alpha

Alpha ends with one of three honest decisions:

| Decision | Meaning |
|---|---|
| `continue_game` | The MIDI-driven loop is compelling; improve editor, gameplay, corpus, and scoring |
| `revise_surface` | The musical information works but the horizontal interaction or mapping needs redesign |
| `stop` | Even clean symbolic input does not produce a worthwhile experience |

Only `continue_game` creates a reason to reopen automated authoring research. Even then, the next content-source investment should be chosen by actual authoring demand rather than by the archived Beta roadmap.
