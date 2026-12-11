/** Shared board ↔ 16:9 frame geometry (keep in sync with FizzNotationBoard). */

export const NOTATION_VIEW_H = 168.75;
export const NOTATION_VIEW_W = 1000;

/** Bottom strip height as fraction of the 16:9 frame. */
export const NOTATION_STRIP_FRAME_RATIO = 0.3;

const BOARD_FRET_PAD_Y = NOTATION_VIEW_H * 0.12;

/** Top horizontal fret line (viewBox y). */
export const NOTATION_TOP_FRET_Y = BOARD_FRET_PAD_Y;

/** Top fret as % from the top of the notation strip. */
export const NOTATION_TOP_FRET_STRIP_RATIO =
  NOTATION_TOP_FRET_Y / NOTATION_VIEW_H;