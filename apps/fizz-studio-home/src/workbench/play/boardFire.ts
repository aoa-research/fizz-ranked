/** Burn band at the meter flame — glyphs eat right-to-left in screen x. */
export const FIRE_FADE_START_X = 118;
export const FIRE_FADE_END_X = 81;

/**
 * Exponential opacity across the band: 1 at START, smooth decay toward END.
 * Lower lambda = longer tail (visible longer before going to ash).
 */
const FADE_LAMBDA = 2.55;

export function fireGlyphOpacity(x: number, enabled: boolean): number {
  if (!enabled) return 1;
  if (x >= FIRE_FADE_START_X) return 1;
  if (x <= FIRE_FADE_END_X) return 0;
  const span = FIRE_FADE_START_X - FIRE_FADE_END_X;
  const t = (x - FIRE_FADE_END_X) / span;
  const op = Math.exp(FADE_LAMBDA * (t - 1));
  return Math.min(1, Math.max(0, op));
}

/** 0 = safe, 1 = fully in the flame. */
export function fireBurnStrength(samples: number[], enabled: boolean): number {
  if (!enabled) return 0;
  let burn = 0;
  for (const x of samples) {
    const op = fireGlyphOpacity(x, true);
    if (op < 0.97) burn = Math.max(burn, 1 - op);
  }
  return burn;
}