/**
 * Colors aligned with level host leaderboard (`levelHostChrome` .level-lb__*).
 * Tier accents match `playJudgmentTiers` / `levelShareMeta.tierAccent`.
 */
export const OG_FONT_FAMILY = "Inter";

export const LB_COLORS = {
  pts: "rgba(182, 248, 255, 0.92)",
  meta: "rgba(232, 240, 242, 0.78)",
  rank: "#49eefc",
  /** OG hero `#N` when board rank is 1 (matches flawless / zero-miss purple). */
  rankFirst: "#b366ff",
  /** OG hero `#N` for rank 2+. */
  rankOther: "rgba(160, 168, 176, 0.92)",
  title: "#ffffff",
  label: "rgba(255, 255, 255, 0.55)",
  invitee: "rgba(232, 240, 242, 0.78)",
  noMisses: "#b366ff",
  badMisses: "#ef4444",
  pass: "#22c55e",
} as const;