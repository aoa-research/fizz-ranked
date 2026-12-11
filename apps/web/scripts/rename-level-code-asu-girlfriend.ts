import { createDb, levelLeaderboardRuns } from "@fizzranked/db";
import { eq } from "drizzle-orm";

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("DATABASE_URL required");
    process.exit(1);
  }
  const db = createDb();
  const updated = await db
    .update(levelLeaderboardRuns)
    .set({ levelCode: "asu-girlfriend" })
    .where(eq(levelLeaderboardRuns.levelCode, "asu-alpha"))
    .returning({ id: levelLeaderboardRuns.id });
  console.info("[level-leaderboard] renamed level_code", {
    from: "asu-alpha",
    to: "asu-girlfriend",
    rows: updated.length,
  });
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});