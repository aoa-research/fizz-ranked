/** OG card copy only — in-app / iframe player uses `no misses`. */
import type { ChallengeQuery } from "@/lib/levelShareMeta";
import { LB_COLORS } from "@/lib/levelOgPalette";

export const OG_ZERO_MISSES_LABEL = "none";

export function ogChallengeMissDisplay(sp: ChallengeQuery): {
  text: string;
  color: string;
} {
  if (sp.ch_miss == null || sp.ch_miss.trim() === "") {
    return { text: "—", color: LB_COLORS.meta };
  }
  const n = Math.max(0, Math.floor(Number(sp.ch_miss.trim())));
  if (!Number.isFinite(n)) {
    return { text: "—", color: LB_COLORS.meta };
  }
  if (n === 0) {
    return { text: OG_ZERO_MISSES_LABEL, color: LB_COLORS.noMisses };
  }
  return {
    text: `${n} ${n === 1 ? "miss" : "misses"}`,
    color: LB_COLORS.badMisses,
  };
}