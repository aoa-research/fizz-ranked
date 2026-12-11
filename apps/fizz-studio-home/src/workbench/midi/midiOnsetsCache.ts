// Exact MIDI onset ms cache (parsed SMF — not 20ms lattice).
import { logger } from "../../logging/logger";
import { loadMidiOnsetsMs } from "./parseMidiOnsetsMs";

type Entry = {
  key: string;
  onsetsMs: number[];
};

/** Stable empty snapshot for useSyncExternalStore (never allocate in getSnapshot). */
export const EMPTY_MIDI_ONSETS: readonly number[] = Object.freeze([]);

let entry: Entry | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function subscribeMidiOnsets(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readMidiOnsetsMs(): readonly number[] {
  return entry?.onsetsMs ?? EMPTY_MIDI_ONSETS;
}

export function midiOnsetsCacheKey(): string | null {
  return entry?.key ?? null;
}

export function clearMidiOnsetsCache(): void {
  if (!entry) return;
  entry = null;
  emit();
}

/** Load/parse MIDI onsets when media changes. Safe to call often. */
export async function ensureMidiOnsetsMs(
  objectUrl: string | null | undefined,
  fileName: string,
  bytes: number,
  fallbackBpm: number,
): Promise<readonly number[]> {
  try {
    const { isLevelHostMode, isLevelHostPath } = await import(
      "../../export/levelHostMode"
    );
    if (isLevelHostMode() || isLevelHostPath()) {
      clearMidiOnsetsCache();
      return EMPTY_MIDI_ONSETS;
    }
    if (!objectUrl) {
      if (entry) {
        entry = null;
        emit();
      }
      return EMPTY_MIDI_ONSETS;
    }
    const key = `${objectUrl}|${fileName}|${bytes}|${fallbackBpm}`;
    if (entry?.key === key) return entry.onsetsMs;
    const onsetsMs = await loadMidiOnsetsMs(objectUrl, fallbackBpm);
    entry = { key, onsetsMs };
    logger.info("midi-onsets", `parsed ${onsetsMs.length} onsets`, {
      fileName,
      fallbackBpm,
    });
    emit();
    return onsetsMs;
  } catch (err) {
    logger.error("midi-onsets", "parse failed", {
      fileName,
      err: err instanceof Error ? err.message : String(err),
    });
    entry = { key: `fail|${fileName}|${bytes}`, onsetsMs: [] };
    emit();
    return entry.onsetsMs;
  }
}
