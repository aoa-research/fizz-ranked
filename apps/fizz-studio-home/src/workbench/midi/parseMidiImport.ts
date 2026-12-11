/**
 * Track MIDI marker import — onsets + first tempo / time-signature.
 * Must match the composition's locked BPM + meter.
 */
import { parseMidiOnsetsMs } from "./parseMidiOnsetsMs";

export type MidiImportClock = {
  bpm: number | null;
  meter: { num: number; den: number } | null;
  onsetsMs: number[];
  noteOnCount: number;
};

function readVarLen(bytes: Uint8Array, i: { at: number }): number {
  let value = 0;
  for (;;) {
    if (i.at >= bytes.length) return value;
    const b = bytes[i.at++]!;
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) return value;
  }
}

/** First tempo (BPM) + first time signature from SMF meta events. */
export function parseMidiClockMeta(
  bytes: Uint8Array,
  fallbackBpm = 120,
): Pick<MidiImportClock, "bpm" | "meter"> {
  if (bytes.length < 14) return { bpm: null, meter: null };
  if (
    bytes[0] !== 0x4d ||
    bytes[1] !== 0x54 ||
    bytes[2] !== 0x68 ||
    bytes[3] !== 0x64
  ) {
    return { bpm: null, meter: null };
  }
  const headerLen =
    (bytes[4]! << 24) | (bytes[5]! << 16) | (bytes[6]! << 8) | bytes[7]!;
  let bpm: number | null = null;
  let meter: { num: number; den: number } | null = null;
  let at = 8 + headerLen;

  while (at + 8 <= bytes.length) {
    if (
      bytes[at] !== 0x4d ||
      bytes[at + 1] !== 0x54 ||
      bytes[at + 2] !== 0x72 ||
      bytes[at + 3] !== 0x6b
    ) {
      break;
    }
    const trackLen =
      (bytes[at + 4]! << 24) |
      (bytes[at + 5]! << 16) |
      (bytes[at + 6]! << 8) |
      bytes[at + 7]!;
    const trackStart = at + 8;
    const trackEnd = Math.min(bytes.length, trackStart + trackLen);
    at = trackEnd;

    let running = 0;
    const cursor = { at: trackStart };
    while (cursor.at < trackEnd) {
      readVarLen(bytes, cursor);
      if (cursor.at >= trackEnd) break;
      let status = bytes[cursor.at]!;
      if (status & 0x80) {
        cursor.at += 1;
        running = status;
      } else {
        status = running;
      }
      if (status === 0) break;
      const hi = status & 0xf0;
      if (status === 0xff) {
        const type = bytes[cursor.at++]!;
        const len = readVarLen(bytes, cursor);
        if (type === 0x51 && len >= 3 && cursor.at + 3 <= trackEnd && bpm == null) {
          const tempoUs =
            (bytes[cursor.at]! << 16) |
            (bytes[cursor.at + 1]! << 8) |
            bytes[cursor.at + 2]!;
          if (tempoUs > 0) bpm = Math.round(60_000_000 / tempoUs);
        }
        if (type === 0x58 && len >= 2 && cursor.at + 2 <= trackEnd && meter == null) {
          const num = bytes[cursor.at]!;
          const denPow = bytes[cursor.at + 1]!;
          const den = 2 ** denPow;
          if (num >= 1 && den >= 1) meter = { num, den };
        }
        cursor.at += len;
      } else if (status === 0xf0 || status === 0xf7) {
        cursor.at += readVarLen(bytes, cursor);
      } else if (hi === 0xc0 || hi === 0xd0) {
        cursor.at += 1;
      } else if (
        hi === 0x90 ||
        hi === 0x80 ||
        hi === 0xa0 ||
        hi === 0xb0 ||
        hi === 0xe0
      ) {
        cursor.at += 2;
      } else {
        break;
      }
    }
    if (bpm != null && meter != null) break;
  }

  return {
    bpm: bpm ?? Math.round(fallbackBpm),
    meter,
  };
}

export function parseMidiImport(
  bytes: Uint8Array,
  fallbackBpm = 120,
): MidiImportClock {
  const clock = parseMidiClockMeta(bytes, fallbackBpm);
  const onsets = parseMidiOnsetsMs(bytes, clock.bpm ?? fallbackBpm);
  return {
    bpm: clock.bpm,
    meter: clock.meter,
    onsetsMs: onsets.map((o) => o.tMs),
    noteOnCount: onsets.length,
  };
}

export function midiMatchesComposition(
  midi: Pick<MidiImportClock, "bpm" | "meter">,
  comp: { bpm: number; meter: { num: number; den: number } },
): string | null {
  if (midi.bpm == null) return "MIDI has no tempo; composition BPM is locked.";
  if (Math.abs(midi.bpm - comp.bpm) > 0.51) {
    return `MIDI is ${midi.bpm} BPM; composition is locked at ${comp.bpm} BPM.`;
  }
  if (midi.meter == null) {
    return "MIDI has no time signature; composition meter is locked.";
  }
  if (
    midi.meter.num !== comp.meter.num ||
    midi.meter.den !== comp.meter.den
  ) {
    return `MIDI is ${midi.meter.num}/${midi.meter.den}; composition is locked at ${comp.meter.num}/${comp.meter.den}.`;
  }
  return null;
}
