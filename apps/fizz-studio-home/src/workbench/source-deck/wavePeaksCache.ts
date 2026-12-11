/** Shared source-deck peak buffer so AM measure zoom crops the same wave as the tape. */
import type { WavePeaks } from "./waveformPeaks";

/** Bump when decoder strategy changes so stale seeded peaks are dropped. */
export const WAVE_PEAKS_CACHE_REV = 2;

let cached: {
  rev: number;
  seedKey: string;
  columns: number;
  peaks: WavePeaks;
} | null = null;

export function publishSourceWavePeaks(
  seedKey: string,
  columns: number,
  peaks: WavePeaks,
): void {
  cached = { rev: WAVE_PEAKS_CACHE_REV, seedKey, columns, peaks };
}

export function readSourceWavePeaks(
  seedKey: string,
  columns?: number,
): WavePeaks | null {
  if (!cached) return null;
  if (cached.rev !== WAVE_PEAKS_CACHE_REV) return null;
  if (cached.seedKey !== seedKey) return null;
  if (columns != null && cached.columns !== columns) return null;
  // Never reuse a fake seed if we might re-decode
  if (cached.peaks.source === "seeded") return null;
  return cached.peaks;
}

export function clearSourceWavePeaks(): void {
  cached = null;
}
