# Fizz annotation — Alpha contract

**Status:** `alpha-active`  
**Version:** `fizz-alpha-1`  
**Date:** 2 November 2026  
**Owns:** immutable contract between authoring and the play runtime

## 1. Purpose

Fizz annotation is media-free JSON describing exactly what the player should draw and judge on level time while binding that level to an immutable full-length playback video.

It preserves enough MIDI provenance to explain every target, but the player does not need the source MIDI file.

```text
MIDI + mapping + sync -- compiler --> Fizz annotation -- player --> run
```

This contract deliberately does not describe how future systems might create annotation. MIDI is the Alpha producer. Other producers may exist later if they satisfy the same invariants.

## 2. Top-level shape

```json
{
  "schemaVersion": "fizz-alpha-1",
  "annotationId": "fizz_a_2ce63b10b4ef7b90",
  "contentHash": {
    "algorithm": "sha256",
    "value": "2ce63b10b4ef7b90..."
  },
  "generator": {
    "name": "fizz-midi-compiler",
    "version": "0.1.0",
    "policies": {
      "notePairing": "fifo-v1",
      "targetGrouping": "exact-tick-v1",
      "timeRounding": "nearest-ms-half-up-v1"
    }
  },
  "media": {},
  "source": {},
  "sync": {},
  "musicalTimeline": {},
  "lanes": [],
  "targets": [],
  "compileSummary": {},
  "warnings": []
}
```

Unknown top-level fields are rejected in Alpha. Schema evolution requires a new `schemaVersion`.

## 3. Identity

`contentHash` is computed over canonical JSON with the entire `contentHash` field and `annotationId` omitted. `annotationId` is `fizz_a_` plus the first 16 lowercase hexadecimal characters of that hash.

The validator:

1. removes those identity fields;
2. canonicalizes the remaining payload;
3. recomputes SHA-256;
4. compares the full hash;
5. recomputes `annotationId`.

The artifact must not contain compile timestamps, local paths, database ids, or random UUIDs. Those belong to the surrounding compile-revision record.

## 4. Media binding and level duration

```json
{
  "media": {
    "sourceVideoSha256": "...",
    "playbackVideoSha256": "...",
    "sourceDurationMs": 105380,
    "playbackDurationMs": 105380,
    "width": 1080,
    "height": 1920
  }
}
```

Required:

- `sourceVideoSha256`: hash of the uploaded source bytes;
- `playbackVideoSha256`: hash of the exact browser-served video bytes;
- source and playback durations. `playbackDurationMs` is the level duration.

Width and height are optional metadata. Codec, filename, and storage path are compile-revision metadata and are not needed by the player contract.

The source and playback asset may be identical. If a MOV is remuxed or transcoded for browser delivery, they differ and the level version binds both. The player refuses a mismatched playback-video hash unless it is explicitly operating in an unranked developer override.

## 5. MIDI source binding

```json
{
  "source": {
    "kind": "midi",
    "musicalAuthority": true,
    "midiSha256": "...",
    "format": 1,
    "ppq": 480,
    "durationTicks": 13440,
    "durationMs": 28000,
    "trackSummaries": [
      {
        "trackId": "trk_00_a184",
        "sourceIndex": 0,
        "name": "Piano",
        "channels": [0],
        "noteCount": 96
      }
    ]
  }
}
```

`trackSummaries` includes only fields necessary to explain mapping and targets. Full raw MIDI events stay in the import inspection record.

## 6. Synchronization

```json
{
  "sync": {
    "mode": "constant-offset",
    "midiOffsetMs": 0,
    "playbackScale": 1
  }
}
```

The invariant is:

```text
levelTimeMs       = midiTimeMs + midiOffsetMs
sourceVideoTimeMs = levelTimeMs
```

`playbackScale` must equal integer `1` in Alpha. Its presence makes the refusal of hidden stretching explicit.

## 7. Musical timeline

```json
{
  "musicalTimeline": {
    "extensionPolicy": "last-midi-state-to-level-end",
    "quantizationPolicy": "none",
    "tempoMap": [
      {
        "tick": 0,
        "midiTimeMs": 0,
        "levelTimeMs": 0,
        "sourceVideoTimeMs": 0,
        "microsecondsPerQuarter": 500000,
        "bpmDisplay": 120,
        "defaulted": false
      }
    ],
    "meterMap": [
      {
        "tick": 0,
        "midiTimeMs": 0,
        "levelTimeMs": 0,
        "sourceVideoTimeMs": 0,
        "numerator": 4,
        "denominatorExponent": 2,
        "denominator": 4,
        "midiClocksPerMetronomeClick": 24,
        "notated32ndNotesPerQuarter": 8,
        "defaulted": false
      }
    ],
    "bars": [
      {
        "index": 0,
        "startTick": 0,
        "endTick": 1920,
        "startMidiTimeMs": 0,
        "endMidiTimeMs": 2000,
        "startLevelTimeMs": 0,
        "endLevelTimeMs": 2000,
        "startSourceVideoTimeMs": 0,
        "endSourceVideoTimeMs": 2000,
        "numerator": 4,
        "denominator": 4,
        "partial": false
      }
    ],
    "beats": [
      {
        "index": 0,
        "barIndex": 0,
        "beatInBar": 0,
        "tick": 0,
        "midiTimeMs": 0,
        "levelTimeMs": 0,
        "sourceVideoTimeMs": 0,
        "downbeat": true
      }
    ]
  }
}
```

All arrays are ordered by tick. MIDI time is derived from tempo; level time adds the constant MIDI offset; source-video time equals level time.

`musicalAuthority: true` means MIDI musical coordinates control the compile. `quantizationPolicy: "none"` forbids Studio or the compiler from relocating notes. `extensionPolicy` says that MIDI end-of-track stops source events but does not terminate the final tempo or meter state.

The validator recomputes:

- tempo segment start times;
- exact tempo-event integer values and source ticks;
- every bar and beat tick;
- the complete time-signature payload and its decoded denominator;
- MIDI times from PPQ and tempo map;
- level times from MIDI offset;
- source-video times from level time;
- `downbeat` from `beatInBar`.

The final tempo and meter segments remain active until `media.playbackDurationMs`, even if MIDI end-of-track occurs earlier. The grid therefore continues through empty portions of the video. Only targets inside `[0, media.playbackDurationMs]` are playable.

## 8. Lanes and mappings

```json
{
  "lanes": [
    {
      "id": "lane_piano",
      "order": 0,
      "name": "Piano",
      "colorToken": "lane.cyan",
      "selectors": [
        {
          "trackIds": ["trk_00_a184"],
          "channels": [0],
          "pitchMin": 48,
          "pitchMax": 84,
          "velocityMin": 1
        }
      ],
      "targetCount": 64
    }
  ]
}
```

Lane invariants:

- length is between one and five;
- `order` is contiguous from zero;
- ids are unique and stable inside the artifact;
- selectors are normalized and ordered;
- target count equals the number of targets citing the lane;
- no source note is selected into two lanes.

Colors are token names, not required literal colors. The runtime may apply a theme while preserving lane identity.

## 9. Targets

```json
{
  "targets": [
    {
      "id": "tgt_22f7bc611d52",
      "laneId": "lane_piano",
      "kind": "chord",
      "startTick": 3840,
      "midiTimeMs": 4000,
      "levelTimeMs": 4000,
      "sourceVideoTimeMs": 4000,
      "durationTicks": 480,
      "durationMs": 500,
      "barIndex": 2,
      "beatInBar": 0,
      "subdivision": {
        "numerator": 0,
        "denominator": 1
      },
      "pitches": [60, 64, 67],
      "representativeVelocity": 98,
      "sourceNotes": [
        {
          "noteId": "note_00_0042",
          "trackId": "trk_00_a184",
          "channel": 0,
          "pitch": 60,
          "velocity": 90,
          "startTick": 3840,
          "endTick": 4320,
          "endLevelTimeMs": 4500,
          "endSourceVideoTimeMs": 4500
        }
      ]
    }
  ]
}
```

Target invariants:

- `levelTimeMs` lies in `[0, media.playbackDurationMs]`;
- MIDI, level, and source-video times obey both sync equations;
- every source note starts at `startTick`;
- all source notes satisfy exactly one lane selector;
- `pitches` is the sorted unique set from source notes;
- `kind` is `note` for one unique pitch and `chord` otherwise;
- representative velocity is the maximum source velocity;
- visual duration is the maximum contributing note duration;
- `barIndex` and `beatInBar` agree with the derived grid;
- `subdivision` is the exact reduced rational start-tick offset inside the beat, not a snapped label;
- id recomputes from the compiler's target-id tuple;
- array order follows the compiler's canonical target order.

Alpha judges only `levelTimeMs`, which equals playback-video time. Duration is for visual phrasing and future hold mechanics.

## 10. Compile summary and warnings

```json
{
  "compileSummary": {
    "sourceTrackCount": 3,
    "sourceNoteCount": 128,
    "assignedNoteCount": 96,
    "unassignedNoteCount": 30,
    "excludedOutOfLevelNoteCount": 2,
    "laneCount": 2,
    "targetCount": 74,
    "barCount": 14,
    "beatCount": 56
  },
  "warnings": [
    {
      "code": "target_before_level",
      "count": 2,
      "sourceNoteIds": ["note_00_0001", "note_00_0002"]
    }
  ]
}
```

Counts are redundant by design and must be verified. They make the artifact auditable without opening the source MIDI.

Warning codes are stable API values. Human prose belongs in the editor's diagnostic catalog, allowing messages to change without changing annotation identity.

## 11. Player contract

Before play, the runtime validates:

1. supported schema version;
2. canonical content hash;
3. bound playback-video hash and level duration;
4. lane count and order;
5. sorted, unique target ids;
6. target/level bounds;
7. sync, grid, and count invariants.

The runtime then needs only:

- media binding;
- lanes;
- playable target times and durations;
- musical grid for bar/beat rendering.

It must not:

- open the MIDI file;
- recompute mapping;
- move targets to a grid;
- infer tempo from video audio;
- mutate the annotation;
- score from visual coordinates.

## 12. Run binding

A play run is a separate object and contains:

- annotation full hash;
- source and playback video hashes;
- playback-video duration;
- runtime ruleset version;
- presentation settings relevant to interpretation;
- input calibration offset;
- timestamped lane inputs;
- raw input events and clock anchors;
- server-recomputed event judgements and summary.

Runs do not live inside annotation. Many runs may point to one immutable revision.

## 13. Compatibility rule

`fizz-alpha-1` is intentionally separate from the archived Beta `.fizz` transient schemas. Alpha does not promise wire compatibility with those experimental formats.

Before a public or ranked format is declared, this Alpha contract will be reviewed using actual editor and playtest evidence. Promotion requires either:

- freezing it as a stable version; or
- writing an explicit deterministic migration from Alpha artifacts.

No archived Beta field is carried forward merely to preserve theoretical compatibility.
