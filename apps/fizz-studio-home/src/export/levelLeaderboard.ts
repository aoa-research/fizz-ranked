import type { LevelLeaderboardRow } from "./levelHostChrome";

export type RunPlacement = {
  rank: number;
  onBoard: boolean;
  /** Row on the board when onBoard */
  boardIndex?: number;
};

/** Rank after a run; `scores` is the full sorted run list from the API. */
export function runPlacement(
  scores: LevelLeaderboardRow[],
  username: string,
  points: number,
  submittedAt: string | null,
): RunPlacement {
  const idx =
    submittedAt != null
      ? scores.findIndex(
          (s) =>
            s.username === username &&
            s.points === points &&
            s.at === submittedAt,
        )
      : scores.findIndex((s) => s.username === username && s.points === points);
  if (idx >= 0) {
    return { rank: idx + 1, onBoard: true, boardIndex: idx };
  }
  const higher = scores.filter((s) => s.points > points).length;
  return { rank: higher + 1, onBoard: false };
}

export function challengeLevelUrl(
  origin: string,
  levelCode: string,
  recipient: string,
  challenger: string,
  points: number,
  accuracyPct: number | null,
  tierLabel: string,
  missCount?: number,
  leaderboardRank?: number | null,
): string {
  const base = origin.replace(/\/$/, "");
  const u = new URL(`${base}/level/${encodeURIComponent(levelCode)}`);
  u.searchParams.set("useri", recipient.trim().slice(0, 24) || "friend");
  u.searchParams.set("from", challenger.trim().slice(0, 24) || "player");
  u.searchParams.set("ch_pts", String(Math.max(0, Math.round(points))));
  if (accuracyPct != null) {
    u.searchParams.set("ch_pct", String(accuracyPct));
  }
  u.searchParams.set("ch_tier", tierLabel);
  u.searchParams.set(
    "ch_miss",
    String(Math.max(0, Math.floor(Number(missCount ?? 0)))),
  );
  if (leaderboardRank != null && Number.isFinite(leaderboardRank)) {
    const rank = Math.max(1, Math.floor(leaderboardRank));
    u.searchParams.set("ch_rank", String(rank));
  }
  return u.toString();
}