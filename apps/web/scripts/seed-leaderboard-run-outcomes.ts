import { createDb, levelLeaderboardRuns } from "@fizzranked/db";
import { desc, eq } from "drizzle-orm";
import {
  accuracyTierLabel,
  seedMissCount,
  seedRunDurationMs,
  seedRunPassed,
} from "../lib/levelLeaderboardOutcome";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("DATABASE_URL required");
    process.exit(1);
  }
  const db = createDb();
  const rows = await db.select().from(levelLeaderboardRuns);
  const rng = mulberry32(0x1b4e);
  let updated = 0;

  for (const row of rows) {
    const tier = accuracyTierLabel(row.accuracyPct);
    const runPassed = seedRunPassed(row.points, row.accuracyPct, rng);
    const runDurationMs = seedRunDurationMs(runPassed, rng);
    const missCount = seedMissCount(row.points, row.accuracyPct, rng);
    await db
      .update(levelLeaderboardRuns)
      .set({ runPassed, runDurationMs, missCount })
      .where(eq(levelLeaderboardRuns.id, row.id));
    console.info("[seed]", {
      id: row.id,
      user: row.username,
      points: row.points,
      accuracyPct: row.accuracyPct,
      tier,
      runPassed,
      runDurationMs,
      missCount,
    });
    updated++;
  }
  console.log("seeded_rows", updated);
  const snapshot = await db
    .select({
      levelCode: levelLeaderboardRuns.levelCode,
      username: levelLeaderboardRuns.username,
      points: levelLeaderboardRuns.points,
      accuracyPct: levelLeaderboardRuns.accuracyPct,
      runPassed: levelLeaderboardRuns.runPassed,
      missCount: levelLeaderboardRuns.missCount,
    })
    .from(levelLeaderboardRuns)
    .orderBy(desc(levelLeaderboardRuns.points))
    .limit(10);
  console.info("[level-leaderboard] db_snapshot", {
    totalRows: rows.length,
    topByPoints: snapshot,
  });
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});