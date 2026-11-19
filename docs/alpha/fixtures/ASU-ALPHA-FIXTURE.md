# ASU Alpha fixture

**Status:** `alpha-active`  
**Recorded:** 2 November 2026  
**Purpose:** first exact Platform MVP level witness

## Source video

```text
local reference: /Users/gallagher/Downloads/v15044gf0000dbhbbt7og65nf0rvfm8g.mov
sha256: 54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2
size: approximately 16 MB
container: MOV/MP4 family
duration: 105.380 seconds
video: H.264, 480 x 854, 105.380 seconds
audio: AAC, 105.369569 seconds
```

The source file is outside the repository. The hash, not the local path, is its portable identity.

## Source MIDI

```text
local reference: /Users/gallagher/Downloads/cole game 1 100bpm.mid
sha256: daf5a8d73f28c32d443479559ed2553ce0aaeffe5600f2d14bdf9d0a910609a5
size: 337 bytes
SMF format: 0
tracks: 1
track name: time
PPQ: 480
tempo: 600000 microseconds per quarter = 100 BPM
meter: 4/4
time-signature raw payload: numerator 4, denominator exponent 2, 24 MIDI clocks/click, 8 notated 32nds/quarter
end tick: 7680
MIDI duration: 9.600 seconds
notes: 31
channels: channel 0
pitches: MIDI 48 only (C3)
velocity range: 65..98
first note tick: 0
last note end tick: 7320
```

At 480 PPQ and 100 BPM:

```text
one quarter note = 480 ticks = 600 ms
one 4/4 bar = 1920 ticks = 2400 ms
four bars = 7680 ticks = 9600 ms
```

The MIDI is therefore already a compact one-lane gameplay tape: note timing is encoded by repeated C3 onsets, while velocity may be retained as strength/presentation evidence.

## Required interpretation

The [Phase 1 challenge](../ROADMAP.md#phase-1--topology) uses the first ten seconds as its playable run window. The full-video compile below still applies to the source fixture and the desktop inspector.

The complete 105.38-second video is the level. The 9.6-second MIDI begins at video time zero and supplies notes for only the first four bars.

```text
levelDurationMs: 105380
midiOffsetMs: 0
noteTapeDurationMs: 9600
tempo: 100 BPM through level end
meter: 4/4 through level end
```

MIDI end-of-track is not level end. After 9.6 seconds, the bar and beat grid continues at 100 BPM in 4/4 while the playable note tape is empty. No stretch factor, video trim, or loop is permitted.

## Expected first compile

- source video and playback asset are hash-bound;
- MIDI source hash matches the value above;
- tempo map has one 100 BPM segment at tick zero;
- tempo remains canonically stored as `600000` microseconds per quarter; `100 BPM` is its display value;
- meter map has one 4/4 segment at tick zero and preserves the full `4,2,24,8` MIDI payload;
- level duration is 105380 ms;
- the first four bars contain the MIDI tape;
- the level grid contains 43 complete 2.4-second bars plus one final partial bar;
- beat markers continue every 600 ms through video end, producing 176 beat starts from 0 through 105000 ms;
- source note count is 31;
- default lane count is one;
- all assigned targets belong to that lane;
- no playable targets exist after 9.6 seconds;
- all pitches remain traceable as MIDI 48;
- exact tick and rational subdivision address are preserved for every note;
- no note is quantized or moved by Studio;
- compile output is byte-identical for identical mapping, offset, video duration, compiler, and schema versions.

## Witness still required

1. Confirm the first MIDI onset belongs at video time zero.
2. Confirm whether source MOV plays reliably in target browsers or needs lossless remux to MP4.
3. Listen/watch through the first 9.6 seconds for note synchronization.
4. Confirm the video and empty 100 BPM/4/4 grid continue correctly after the final note.
5. Confirm whether the 31 onsets read as one satisfying lane.
6. Record the final mapping, compiled annotation hash, and level version id.

The level geometry spans the full video, and the Phase 1 challenge finishes at ten seconds.
