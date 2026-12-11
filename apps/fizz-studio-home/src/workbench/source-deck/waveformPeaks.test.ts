import { describe, expect, it } from "vitest";
import {
  peakColumnsForDurationMs,
  peakMsPerColumn,
  peaksFromChannel,
  WAVE_PEAK_MS,
} from "./waveformPeaks";

describe("wave peak column budget", () => {
  it("targets ~1–5ms per column (default 2ms)", () => {
    expect(WAVE_PEAK_MS).toBe(2);
    const cols = peakColumnsForDurationMs(2400, 2);
    expect(cols).toBe(1200);
    expect(peakMsPerColumn(2400, cols)).toBeCloseTo(2, 6);
  });

  it("clamps long media so AM crop stays in the 1–5ms band", () => {
    const cols = peakColumnsForDurationMs(105_380, 2);
    expect(cols).toBeLessThanOrEqual(48_000);
    const ms = peakMsPerColumn(105_380, cols);
    expect(ms).toBeGreaterThanOrEqual(1);
    expect(ms).toBeLessThanOrEqual(5.5);
  });

  it("maps samples uniformly so column i is time i/N (playhead sync)", () => {
    const data = new Float32Array(1000);
    for (let i = 0; i < 500; i++) data[i] = 0;
    for (let i = 500; i < 1000; i++) data[i] = 1;
    const peaks = peaksFromChannel(data, 10);
    // First half silent-ish, second half hot
    expect(Math.abs(peaks[0]!)).toBeLessThan(0.1);
    expect(Math.abs(peaks[1]!)).toBeLessThan(0.1);
    expect(Math.abs(peaks[peaks.length - 1]!)).toBeGreaterThan(0.5);
  });
});
