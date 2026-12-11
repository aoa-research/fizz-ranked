import { describe, expect, it } from "vitest";
import { measureIndexAtScrubMs } from "./playMeasureMissRecovery";

const TL = [
  { startMs: 0, endMs: 2000 },
  { startMs: 2000, endMs: 4000 },
  { startMs: 4000, endMs: 6000 },
];

describe("measureIndexAtScrubMs", () => {
  it("maps scrub ms into measure index", () => {
    expect(measureIndexAtScrubMs(TL, 0)).toBe(0);
    expect(measureIndexAtScrubMs(TL, 1999)).toBe(0);
    expect(measureIndexAtScrubMs(TL, 2000)).toBe(1);
    expect(measureIndexAtScrubMs(TL, 5500)).toBe(2);
  });
});