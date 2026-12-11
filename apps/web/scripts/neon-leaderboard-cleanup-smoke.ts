import { createDb, levelLeaderboardRuns, sql } from "@fizzranked/db";
import { inArray, like, or } from "drizzle-orm";

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("DATABASE_URL required");
    process.exit(1);
  }
  const db = createDb();
  const deleted = await db
    .delete(levelLeaderboardRuns)
    .where(
      or(
        inArray(levelLeaderboardRuns.username, ["neon-api-smoke", "smoke-test"]),
        like(levelLeaderboardRuns.levelCode, "neon-smoke%"),
      ),
    )
    .returning({ id: levelLeaderboardRuns.id });

  console.log("deleted_rows", deleted.length);

  const remaining = await db.execute(
    sql`select count(*)::int as n from level_leaderboard_runs where username in ('neon-api-smoke','smoke-test') or level_code like 'neon-smoke%'`,
  );
  const n = remaining.rows?.[0]?.n as number | undefined;
  console.log("remaining_smoke", n ?? "?");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});