/**
 * Exact MIDI note-on times in ms (tempo map aware). Not lattice / 20ms buckets.
 */

export type MidiOnsetMs = {
  /** Absolute ms from SMF tick 0 using the file tempo map (fallback BPM if none). */
  tMs: number;
  tick: number;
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

function ticksToMs(
  tick: number,
  ppq: number,
  tempoUsPerQuarter: number,
): number {
  if (ppq <= 0) return 0;
  return (tick * tempoUsPerQuarter) / (ppq * 1000);
}

/**
 * Collect note-on (vel>0) onsets as absolute ms.
 * @param fallbackBpm used when the SMF has no tempo meta (default 120).
 */
export function parseMidiOnsetsMs(
  bytes: Uint8Array,
  fallbackBpm = 120,
): MidiOnsetMs[] {
  if (bytes.length < 14) return [];
  // MThd
  if (
    bytes[0] !== 0x4d ||
    bytes[1] !== 0x54 ||
    bytes[2] !== 0x68 ||
    bytes[3] !== 0x64
  ) {
    return [];
  }
  const headerLen =
    (bytes[4]! << 24) | (bytes[5]! << 16) | (bytes[6]! << 8) | bytes[7]!;
  const division = (bytes[12]! << 8) | bytes[13]!;
  if (division & 0x8000) {
    // SMPTE — unsupported for markers
    return [];
  }
  const ppq = division || 480;
  let tempoUs = Math.round(60_000_000 / Math.max(1, fallbackBpm));

  const onsets: MidiOnsetMs[] = [];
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

    let tick = 0;
    let i = trackStart;
    let running = 0;
    const cursor = { at: i };

    while (cursor.at < trackEnd) {
      const delta = readVarLen(bytes, cursor);
      tick += delta;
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
        if (type === 0x51 && len >= 3 && cursor.at + 3 <= trackEnd) {
          tempoUs =
            (bytes[cursor.at]! << 16) |
            (bytes[cursor.at + 1]! << 8) |
            bytes[cursor.at + 2]!;
        }
        cursor.at += len;
      } else if (status === 0xf0 || status === 0xf7) {
        const len = readVarLen(bytes, cursor);
        cursor.at += len;
      } else if (hi === 0xc0 || hi === 0xd0) {
        cursor.at += 1;
      } else if (hi === 0x90 || hi === 0x80 || hi === 0xa0 || hi === 0xb0 || hi === 0xe0) {
        const data1 = bytes[cursor.at++]!;
        const data2 = bytes[cursor.at++]!;
        if (hi === 0x90 && data2 > 0) {
          onsets.push({
            tick,
            tMs: ticksToMs(tick, ppq, tempoUs),
          });
        }
        void data1;
      } else {
        break;
      }
    }
  }

  onsets.sort((a, b) => a.tMs - b.tMs || a.tick - b.tick);
  // Dedupe identical ms (chords → one marker bar)
  const out: MidiOnsetMs[] = [];
  let lastMs = Number.NaN;
  for (const o of onsets) {
    if (o.tMs === lastMs) continue;
    out.push(o);
    lastMs = o.tMs;
  }
  return out;
}

/** Fetch + parse onsets for a MIDI object URL. */
export async function loadMidiOnsetsMs(
  objectUrl: string | undefined | null,
  fallbackBpm = 120,
): Promise<number[]> {
  if (!objectUrl) return [];
  try {
    const res = await fetch(objectUrl);
    const buf = await res.arrayBuffer();
    return parseMidiOnsetsMs(new Uint8Array(buf), fallbackBpm).map((o) => o.tMs);
  } catch {
    return [];
  }
}
