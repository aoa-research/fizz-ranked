/** Dummy ASU Alpha facts for placeholder UI only. */
export const ASU_ALPHA = {
  title: "ASU Alpha",
  slug: "asu-alpha",
  videoDurationSec: 105.38,
  midiTapeDurationSec: 9.6,
  bpm: 100,
  timeSignature: "4/4",
  noteCount: 31,
  pitch: "C3",
  pitchMidi: 48,
  midiOffsetMs: 0,
  visibility: "PRIVATE",
  operator: "admin@aoa.capital",
  draftRevision: "r7",
} as const;

export const DESK_NOTES = [
  { id: "n1", bar: 1, beat: 1, tick: 0, label: "C3" },
  { id: "n2", bar: 1, beat: 2, tick: 480, label: "E3" },
  { id: "n3", bar: 1, beat: 3, tick: 960, label: "G3" },
  { id: "n4", bar: 1, beat: 4, tick: 1440, label: "C4" },
  { id: "n5", bar: 2, beat: 1, tick: 1920, label: "G3" },
  { id: "n6", bar: 2, beat: 2, tick: 2400, label: "F3" },
  { id: "n7", bar: 3, beat: 1, tick: 3840, label: "C3" },
  { id: "n8", bar: 3, beat: 3, tick: 4800, label: "A3" },
] as const;

export const SELECTED_NOTE = {
  tick: 3840,
  barBeat: "3:1",
  pitch: 48,
  pitchName: "C3",
  velocity: 92,
  midiTimeSec: 3.84,
  levelTimeSec: 3.84,
} as const;
