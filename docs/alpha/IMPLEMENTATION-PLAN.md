# V1 Alpha implementation plan

**Status:** `historical`; superseded 2 November 2026 by [PRD-PLATFORM-MVP.md](PRD-PLATFORM-MVP.md)  
**Date:** 1 November 2026  
**Depends on:** [MVP V1 Alpha](MVP-V1-ALPHA.md), [MIDI compiler](MIDI-COMPILER.md), [Fizz annotation](FIZZ-ANNOTATION.md)

## 1. Objective

Build the smallest end-to-end application that takes one rights-clean video/MIDI pair through import, lane mapping, deterministic compilation, horizontal play, and diagnostic results.

The plan deliberately proves data before polish and gameplay before automated authoring.

## 2. Build shape

Start with one application repository and one process boundary unless the existing app already dictates otherwise.

Required internal packages or modules:

```text
app/editor             project, import, mapping, sync, inspection
app/player             horizontal renderer, input, judgement, results
core/midi              parser adapter and normalized inspection
core/compiler          mapping, timing, grouping, canonical annotation
core/annotation        types, schema, validator, canonical hashing
core/runtime           media clock and event matching
service/persistence    projects, assets, revisions, runs
fixtures               synthetic MIDI and one rights-clean video/MIDI pair
```

Names may change. Dependency direction may not:

```text
editor -> compiler -> annotation
player -------------> annotation
player -> runtime

player -X-> MIDI parser
compiler -X-> video/audio analysis
```

## 3. Milestone 0 — archive and contracts

Deliverables:

- Alpha documentation package is controlling;
- Beta research is indexed and frozen;
- annotation types and schema exist;
- compiler policies have version constants;
- a canonical JSON and hash procedure is tested;
- fixture ownership and rights are recorded.

Gate:

> A reviewer can explain the Alpha loop without mentioning separation, transient extraction, ASR, training, or GPUs.

## 4. Milestone 1 — MIDI inspection

Deliverables:

- import format 0/1 PPQ MIDI;
- reject format 2 and SMPTE timing clearly;
- normalize tempo and time-signature maps;
- pair notes deterministically;
- derive note times, bars, beats, and warnings;
- expose tracks, channels, pitch ranges, velocities, and duration in a basic inspector;
- golden fixtures cover default tempo/meter and changes.

Gate:

> Known fixture values match an independent MIDI listing and the compiler accumulates no visible timing drift.

## 5. Milestone 2 — deterministic annotation compiler

Deliverables:

- draft mapping model for one to five lanes;
- selector validation and overlap refusal;
- exact-tick target grouping;
- constant video offset;
- out-of-range diagnostics;
- canonical `fizz-alpha-1` serialization;
- annotation validator;
- input fingerprint, content hash, and immutable revision record;
- compile-twice identity test.

Gate:

> The same sources, mapping, sync, compiler version, and policies emit byte-identical valid annotation on repeated runs.

## 6. Milestone 3 — minimal mapping editor

Deliverables:

- local project and asset records;
- video metadata and playback;
- track list and note-density summary;
- bar/beat ruler and note timeline;
- create, name, color, order, and remove lanes;
- assign track/channel/pitch/velocity selectors;
- set and nudge synchronization offset;
- selection inspector tracing notes to prospective targets;
- compile action and revision inspector;
- annotation JSON export.

Gate:

> An author can produce a valid revision without editing JSON or using a command line.

## 7. Milestone 4 — horizontal play runtime

Deliverables:

- load exact video plus annotation;
- validate hashes and invariants before play;
- one to five horizontal lanes;
- request-animation-frame renderer driven by the media clock;
- target travel toward a fixed hit line;
- bar/downbeat marks;
- keyboard mapping per lane;
- onset judgement using a versioned diagnostic ruleset;
- pause, resume, seek/restart, and buffer handling;
- debug timing overlay;
- local run record and result screen.

Gate:

> The player completes the full fixture without target order errors, cumulative drift, or scoring from screen coordinates.

## 8. Milestone 5 — Alpha witness

Run one primary fixture and at least two smaller technical fixtures.

### Technical evidence

- input asset hashes;
- mapping and offset;
- compiler and schema versions;
- canonical annotation and hash;
- compile identity result;
- validator result;
- target provenance spot checks at beginning, middle, and end;
- video/tape synchronization observation at beginning, middle, and end;
- run event log and result summary;
- known warnings and limitations.

### Human evidence

Ask at least three playtesters:

- Did the targets feel connected to the video and audio?
- Could you understand which lane to act on?
- Could you tell why you missed?
- Did you want to retry?
- Which mapping or visual density felt best?

This is directional product evidence, not statistical validation.

Gate:

> Record `continue_game`, `revise_surface`, or `stop`, with the fixture and run hashes attached.

## 9. Test matrix

| Layer | Required tests |
|---|---|
| MIDI parser | chunk validation, delta times, running status if supported by adapter, formats 0/1, PPQ, defaults |
| Note normalization | velocity-zero note-off, overlap FIFO, dangling/unmatched warnings |
| Musical clock | tempo changes, meter changes, partial bars, independent expected timings |
| Mapping | lane bounds, empty lane, overlap rejection, filters, unassigned counts |
| Compiler | grouping, offset, target exclusion, stable ids, canonical order |
| Annotation | schema, recomputed counts/times/ids/hash, malformed artifact refusal |
| Runtime | clock transitions, seek/pause/buffer, nearest target match, miss expiry |
| End-to-end | import -> map -> compile -> validate -> play -> result |

## 10. Instrumentation

Alpha instrumentation is local and diagnostic.

Record:

- compile duration and failure code;
- source/assigned/unassigned/excluded note counts;
- lane and target counts;
- runtime dropped/long frames;
- buffer and resynchronization events;
- input-to-target deltas;
- restarts and completed runs.

Do not add third-party analytics before the fixture loop works. Never put local asset paths or raw media in exported analytics.

## 11. Performance budgets

These are engineering targets, not product promises:

- MIDI inspection under 500 ms for a normal Alpha file on the development machine;
- compilation under 250 ms after inspection is cached;
- editor interaction remains responsive with 10,000 source notes;
- player maintains the display refresh target with 5,000 compiled targets by windowing visible events;
- runtime keeps only nearby targets in its active matching set;
- no network request is required to compile or play a local project.

If a budget fails, measure before introducing workers, queues, or a distributed architecture.

## 12. Alpha fixture package

Each reproducible fixture contains:

```text
fixture-name/
  RIGHTS.md
  video.<ext>
  source.mid
  mapping.json
  expected-inspection.json
  expected.fizz.json
  expected.sha256
  NOTES.md
```

Large media may be stored outside Git, but its expected hash and acquisition instructions remain in the fixture manifest.

## 13. Definition of done

V1 Alpha is done when:

- the current docs contain no active dependency on the Beta research stack;
- one application implements import, inspect, map, offset, compile, validate, play, and results;
- Alpha MIDI subset and refusal behavior are tested;
- the annotation schema and canonical hashing are implemented;
- the same compile inputs produce byte-identical artifacts;
- one primary rights-clean fixture plays end to end;
- a rendered target can be traced to source notes without consulting hidden state;
- the player refuses invalid annotation and mismatched media;
- a short human playtest report produces one of the three Alpha decisions.

## 14. Work that stays locked

Until the Alpha decision is `continue_game`, do not schedule:

- BandIt, DnR, SAM Audio, Demucs, ASR, audio onset, or beat-detection work;
- rented GPU experiments;
- custom training or dataset collection;
- automatic video-to-MIDI generation;
- media warping or automatic difficulty algorithms;
- public creator upload, feed, social, monetization, or competitive ranking work.

After `continue_game`, reopen only the smallest next bottleneck shown by actual author and player behavior.
