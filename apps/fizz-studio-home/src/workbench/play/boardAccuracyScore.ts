/** HUD accuracy % — see playAccuracy.ts (ms-scaled progressive curve + miss-as-zero rollup). */
import { JUDGMENT_TIERS } from "./playJudgmentTiers";

export {
  formatPlayAccuracyPercent,
  formatRunAccuracyPercent,
  judgedPlayCount,
  JUDGMENT_TIERS,
  tierForAccuracy,
  tierForRunAccuracy,
  type AccuracyTier,
} from "./playJudgmentTiers";

export const SCORE_TIER_PURPLE = JUDGMENT_TIERS.flawless.color;
export const FLAWLESS_ACCURACY_MIN = 95;