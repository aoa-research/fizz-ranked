# V1 Alpha MIDI compiler

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Owns:** deterministic conversion from Standard MIDI File to Fizz annotation  
**Output contract:** [FIZZ-ANNOTATION.md](FIZZ-ANNOTATION.md)

## 1. Compiler job

The compiler does not hear or understand media. It translates already-authored symbolic music onto the video's media clock.

```text
Standard MIDI File
  + source/playback video identity
  + full playback-video duration
  + explicit lane mapping
  + constant MIDI offset
  + compiler policy version
        |
        v
canonical Fizz annotation
```

The conversion must be deterministic, inspectable, and reversible enough to trace any Fizz target to its source MIDI note or notes.

## 1.1 Canonical musical-source law

The MIDI file is the canonical musical base unit. The compiler is a lossless musical-coordinate translator plus a game-lane projection.

It must preserve:

- PPQ exactly;
- every tempo event at its exact source tick and exact integer microseconds per quarter note;
- every time-signature event at its exact source tick, including numerator, denominator exponent, MIDI clocks per metronome click, and notated 32nd-notes per quarter;
- every note start/end tick, channel, pitch, and velocity;
- track order, track identity, and relevant names/program metadata;
- tempo and meter change order;
- end-of-track position as source metadata.

It may derive:

- human-readable BPM from exact MIDI tempo;
- MIDI time and level time from ticks;
- bar and beat boundaries from PPQ plus time-signature state;
- exact reduced subdivision fractions from note ticks;
- continuing bar/beat geometry after MIDI end-of-track by extending the final tempo/meter state to video end;
- playable lane targets from an explicit author mapping.

It may not:

- estimate a different BPM;
- choose a different meter;
- quantize, snap, swing, humanize, stretch, or relocate source notes;
- replace a tempo or meter event with a nearby preset;
- infer note subdivisions from audio;
- treat a display rounding as canonical data;
- let a lane mapping mutate the underlying MIDI coordinates.

If Studio later edits or creates MIDI, that edit produces a new MIDI source asset and therefore a new compile input. It does not silently patch canonical geometry downstream.

## 2. Supported source subset

Alpha accepts:

- Standard MIDI File format 0 or 1;
- PPQ/ticks-per-quarter-note time division;
- note-on, note-off, track name, instrument name, tempo, the complete four-byte time-signature payload, end-of-track, channel, pitch, and velocity data;
- tempo and time-signature changes;
- up to five mapped Fizz lanes.

Alpha rejects:

- format 2 files;
- SMPTE time division;
- corrupted chunk lengths or invalid variable-length quantities;
- negative or non-monotonic delta-time decoding;
- conflicting tempo events at the same tick;
- conflicting time-signature events at the same tick;
- mappings that select the same source note into multiple lanes.

Other MIDI messages may be retained in inspection metadata but do not affect Alpha targets.

## 3. Normalized intermediate representation

Parsing produces a `MidiInspection` before any game mapping:

```text
MidiInspection
|- source hash and byte size
|- format and PPQ
|- tracks[]
|    |- stable track id
|    |- original index and names
|    |- channels and programs observed
|    `- notes[]
|- tempo events[]
|- time-signature events[]
|- normalized notes[]
|- musical duration
`- warnings[]
```

Every structurally normalized note includes the original musical values unchanged:

- deterministic source note id;
- source track index and stable track id;
- channel;
- pitch `0..127`;
- velocity `1..127`;
- start tick and end tick;
- start and end MIDI time in milliseconds after tempo conversion;
- exact reduced rational tick address within its beat;
- ordinal among notes sharing track/channel/pitch.

The inspection object is editor data. The player does not receive it.

## 4. Event normalization

### Note pairing

Treat `note_on` with velocity zero as `note_off`.

Maintain one FIFO queue per `(track, channel, pitch)`. A note-on enters the queue. A note-off closes the oldest open note in that queue. FIFO makes overlapping same-pitch notes deterministic and preserves their source order.

Recovery rules:

- unmatched note-off: ignore and emit `unmatched_note_off` warning;
- open note-on at end of track: close at the track's end tick and emit `closed_at_track_end` warning;
- zero-duration note after pairing: keep it for inspection but exclude it from playable mapping unless policy explicitly permits taps at that tick.

No recovery rule may be silent.

### Global meta events

Tempo and time-signature events may appear on any track in a format 1 file. Merge them by absolute tick.

At the same tick:

- identical events collapse to one event with all source references retained;
- conflicting values are a compile error;
- source track order never arbitrarily chooses the winner.

If no tempo event exists at tick zero, insert the MIDI default `500000` microseconds per quarter note, or 120 BPM.

If no time-signature event exists at tick zero, insert `4/4`.

Inserted defaults are marked `defaulted: true` in compiler diagnostics and the annotation maps.

A normalized time-signature event preserves all Standard MIDI fields:

```text
numerator
denominatorExponent
denominator = 2 ^ denominatorExponent
midiClocksPerMetronomeClick
notated32ndNotesPerQuarter
```

For the attached ASU MIDI these are `4`, `2`, `4`, `24`, and `8`. Studio may display `4/4`; the artifact retains the raw exponent and both auxiliary fields.

## 5. Tick-to-time conversion

Let:

- `P` be PPQ;
- `q_j` be the tick of tempo segment `j`;
- `u_j` be that segment's microseconds per quarter note;
- `T(q_j)` be accumulated time at the segment start.

For tick `q` inside segment `j`:

```text
T_us(q) = T_us(q_j) + (q - q_j) * u_j / P
```

The implementation accumulates rational or sufficiently wide integer values across segments and rounds only when serializing `timeMs`. It must not repeatedly round each delta and accumulate drift.

Serialization rounds to the nearest integer millisecond with a documented half-up rule. Source ticks remain in the artifact, so musical identity is not lost.

Tempo in BPM is display data:

```text
bpm = 60,000,000 / microsecondsPerQuarter
```

The exact integer microseconds-per-quarter value remains canonical.

Studio must not round `bpmDisplay` back into a replacement tempo. For example, an exact tempo that displays as `119.9999 BPM` remains its original integer microseconds-per-quarter value.

## 6. Meter, beats, and bars

For a time signature `numerator/denominator`:

```text
beatTicks = PPQ * 4 / denominator
barTicks  = numerator * beatTicks
```

Alpha requires the resulting tick lengths to be representable exactly for the source PPQ. Otherwise the file is rejected with `fractional_meter_tick` rather than silently drifting.

The compiler emits:

- every time-signature segment;
- beat boundaries;
- bar boundaries and bar indexes;
- each boundary's tick, MIDI time, level time, and source-video time.

For every note or target, it also emits an exact subdivision address inside the containing beat. If a note begins `r` ticks after a beat of `B` ticks, reduce `r/B` to lowest terms:

```text
subdivision.numerator   = r / gcd(r, B)
subdivision.denominator = B / gcd(r, B)
```

This is a coordinate, not a quantizer. A note at an unusual MIDI tick retains that exact rational address; the compiler does not move it onto a preferred menu such as eighths or sixteenths.

Standard MIDI usually does not declare a global “subdivision preset.” PPQ supplies resolution and event ticks supply positions. Fizz subdivision is therefore the exact fraction already encoded by those ticks, not a guessed rhythmic class.

A time-signature event begins a new meter segment and a new bar at its tick. If it interrupts an incomplete prior bar, that prior bar is emitted as `partial: true`. Pickup material before the first complete bar may also be partial.

Tempo changes do not reset bar numbering. They change tick-to-time conversion only.

## 7. Full-video level and synchronization

The complete playback video defines level duration:

```text
levelDurationMs = playbackVideo.durationMs
```

The compiler first computes MIDI time from ticks, then projects it onto level time:

```text
levelTimeMs       = midiTimeMs + midiOffsetMs
sourceVideoTimeMs = levelTimeMs
```

`midiOffsetMs` is a signed integer. It is `0` when MIDI begins with the video, as in the ASU fixture. Alpha fixes playback scale at `1`; no other transform is legal.

MIDI end-of-track does not end the level. Tempo and meter are stateful: the final declared tempo and meter remain active until `levelDurationMs`. The compiler extends bars and beats across the remaining video even when the target tape is empty. If the video ends between bar boundaries, the last bar is emitted as `partial: true`.

A MIDI shorter than the video is valid and produces an empty tape after its final note. Targets with `levelTimeMs < 0` or `levelTimeMs > levelDurationMs` are excluded from playable output and reported by source id. MIDI notes beyond the video are warnings; they do not extend or stretch the level.

## 8. Lane mapping

### Mapping object

Each lane has:

- stable lane id;
- display order `0..laneCount-1`;
- name and color token;
- one or more source selectors;
- optional minimum velocity;
- target policy version.

A source selector may constrain:

- track id;
- channel or set of channels;
- inclusive pitch range.

Track selection is the normal Alpha workflow. Channel and pitch filters exist to handle multi-part tracks without editing the source MIDI.

### Mapping invariants

- One to five lanes must exist.
- Every lane must select at least one playable note.
- One source note may map to at most one lane.
- Unassigned notes are legal and counted.
- Lane order is explicit; it is never inferred from pitch at play time.
- Mapping changes require a new compile revision.

### Suggested mappings are not decisions

The editor may offer deterministic suggestions, such as one lane per nonempty track or low/mid/high pitch bands. A suggestion is copied into the explicit draft mapping and becomes ordinary author-controlled data. The compiler never uses an unstored heuristic.

## 9. From MIDI notes to Alpha targets

Alpha tests onset play. It preserves note duration for rendering but does not require a release input.

### Chord grouping

Within each lane, all mapped notes with the exact same start tick form one target group.

The group contains:

- one target id;
- lane id;
- start tick and compiled video time;
- all contributing source note ids;
- sorted unique pitches;
- per-note velocities and durations;
- representative velocity: maximum source velocity;
- visual duration: maximum contributing duration;
- `kind: "note"` for one pitch or `kind: "chord"` for multiple pitches.

No time-tolerance grouping exists in Alpha. MIDI already supplies an exact symbolic tick. Notes one tick apart remain separate targets.

### Target ordering

Canonical order is:

1. `timeMs` ascending;
2. lane order ascending;
3. start tick ascending;
4. sorted source note ids.

The ordering must not depend on map iteration or database row order.

### Target ids

Target ids are deterministic from the normalized tuple:

```text
(laneId, startTick, sortedSourceNoteIds, targetPolicyVersion)
```

IDs may be a readable prefix plus a truncated cryptographic digest. Random UUIDs are forbidden inside deterministic compile output.

## 10. Compilation passes

The compiler executes these passes in order:

1. **Bind assets** — hash MIDI, source video, and playback video; read the full playback duration.
2. **Parse MIDI** — decode chunks, tracks, delta times, and supported events.
3. **Normalize meta** — merge tempo and meter maps; insert explicit defaults.
4. **Normalize notes** — pair note events and emit recovery warnings.
5. **Build musical clock** — calculate exact segment starts and tick-to-time conversion.
6. **Derive grid** — extend the final tempo/meter state to video end and emit beats, bars, and a final partial bar when required.
7. **Validate mapping** — normalize selectors and prove no source-note overlap.
8. **Select notes** — assign source notes or count them unassigned.
9. **Group targets** — collapse exact same-tick lane chords.
10. **Project sync** — apply the constant MIDI offset and mark out-of-level material.
11. **Serialize** — emit fields in canonical order under the Alpha annotation schema.
12. **Validate** — recompute time, grid, ids, counts, and invariants from the output.
13. **Hash** — canonicalize JSON without `contentHash`, compute SHA-256, then insert the hash.

A failure before pass 11 produces diagnostics, not a partial annotation. A validator failure after serialization is a compiler defect and must block the revision.

## 11. Canonicalization

Determinism requires:

- UTF-8 JSON;
- normalized Unicode strings;
- integers for ticks and serialized milliseconds;
- exact integer microseconds per quarter note;
- mapping arrays sorted by declared order and stable ids;
- object keys in the schema's canonical order or a formal canonical-JSON encoding;
- no timestamps, host paths, random ids, or machine-specific metadata inside the hashed payload;
- compiler version and policy versions inside the payload.

Operational metadata such as compile wall time may be stored beside the artifact, not inside its identity.

## 12. Compiler diagnostics

Every compile returns a structured report even when successful:

```text
status: success | failure
errors[]
warnings[]
counts:
  tracks
  sourceNotes
  assignedNotes
  unassignedNotes
  excludedOutOfLevelNotes
  targetGroups
  bars
  beats
```

Warnings have a stable code, human message, and source references. Tests assert codes, not prose.

## 13. Required tests

### Unit fixtures

- format 0 with one tempo, one meter, and one track;
- format 1 with tempo metadata on a separate track;
- absent tempo and meter defaults;
- one tempo change mid-piece;
- one time-signature change;
- pickup/partial bar;
- same-tick chord grouping;
- overlapping same-pitch notes using FIFO pairing;
- note-on velocity zero as note-off;
- unmatched and dangling notes with warnings;
- channel and pitch-range mapping;
- mapping overlap rejection;
- positive and negative MIDI offsets;
- MIDI shorter than video with continuing tempo/meter and an empty tape;
- final partial bar at video end;
- out-of-level target exclusion;
- rational subdivision addresses without quantization;
- unsupported format 2 and SMPTE rejection.

### Golden tests

For each fixture, store:

- source MIDI;
- mapping and sync input;
- expected normalized inspection summary;
- expected canonical annotation;
- expected SHA-256.

Two independent runs must emit byte-identical annotation. At least one timing fixture must have expected values calculated independently from the implementation.

### End-to-end fixture

One rights-clean video/MIDI pair must prove:

- editor inspection matches the source DAW or known MIDI listing;
- visible bars and notes remain aligned from beginning to end;
- each played target traces to the correct source notes;
- no cumulative tick-to-time drift is visible;
- recompile identity is stable.
