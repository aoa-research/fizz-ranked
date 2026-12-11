/** Index of the measure whose wall-time range contains `scrubMs`. */
export function measureIndexAtScrubMs(
  timeline: ReadonlyArray<{ startMs: number; endMs: number }>,
  scrubMs: number,
): number {
  if (!timeline.length) return 0;
  for (let i = timeline.length - 1; i >= 0; i--) {
    if (scrubMs >= timeline[i]!.startMs - 0.5) return i;
  }
  return 0;
}