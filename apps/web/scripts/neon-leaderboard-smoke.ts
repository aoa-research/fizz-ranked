import { createDb, levelLeaderboardRuns, sql } from "@fizzranked/db";
import { eq } from "drizzle-orm";
import {
  appendLevelLeaderboardScore,
  levelLeaderboardUsesDatabase,
  listLevelLeaderboard,
} from "../lib/levelLeaderboard";

async function main() {
  if (!levelLeaderboardUsesDatabase()) {
    console.error("FAIL: DATABASE_URL not set");
    process.exit(1);
  }
  const db = createDb();
  const table = await db.execute(
    sql`select to_regclass('public.level_leaderboard_runs') as reg`,
  );
  const reg = table.rows?.[0]?.reg as string | null;
  console.log("table_exists", reg === "level_leaderboard_runs");

  const code = `neon-smoke-${Date.now()}`;
  const after = await appendLevelLeaderboardScore(code, {
    username: "smoke-test",
    points: 42,
    accuracyPct: 88.5,
    runPassed: true,
    runDurationMs: 72_000,
    missCount: 0,
  });
  const mine = after.filter(
    (r) => r.username === "smoke-test" && r.points === 42,
  );
  console.log("append_ok", mine.length === 1);
  console.log("accuracy_ok", mine[0]?.accuracyPct === 88.5);

  const again = await listLevelLeaderboard(code);
  console.log("list_ok", again.length >= 1);

  const safe = code.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "level";
  await db
    .delete(levelLeaderboardRuns)
    .where(eq(levelLeaderboardRuns.levelCode, safe));
  const cleared = await listLevelLeaderboard(code);
  console.log("cleanup_ok", cleared.length === 0);
}

main().catch((e) => {
  console.error("FAIL", e instanceof Error ? e.message : e);
  process.exit(1);
});