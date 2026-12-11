import fs from "node:fs/promises";
import path from "node:path";
import { createDb, levelLeaderboardRuns } from "@fizzranked/db";
import { eq } from "drizzle-orm";

export type LevelScoreRow = {
  username: string;
  points: number;
  accuracyPct?: number | null;
  runPassed?: boolean;
  runDurationMs?: number | null;
  missCount?: number;
  at: string;
};

export type LevelScoreAppend = {
  username: string;
  points: number;
  accuracyPct: number | null;
  runPassed: boolean;
  runDurationMs: number | null;
  missCount: number;
};

type BoardFile = {
  schema: "fizz-level-leaderboard-0";
  scores: LevelScoreRow[];
};

function safeLevelCode(code: string): string {
  return code.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "level";
}

function fileBoardPath(code: string): string {
  return path.join(
    process.cwd(),
    "data",
    "level-leaderboards",
    `${safeLevelCode(code)}.json`,
  );
}

export function levelLeaderboardUsesDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function sortRuns(scores: LevelScoreRow[]): LevelScoreRow[] {
  return [...scores].sort(
    (a, b) => b.points - a.points || b.at.localeCompare(a.at),
  );
}

function normalizeAccuracy(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n * 100) / 100));
}

function normalizeRunPassed(raw: unknown, points: number): boolean {
  if (typeof raw === "boolean") return raw;
  if (raw === "true" || raw === 1) return true;
  if (raw === "false" || raw === 0) return false;
  return points > 0;
}

function normalizeDurationMs(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function normalizeMissCount(raw: unknown): number {
  if (raw == null || raw === "") return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

async function readFileBoard(code: string): Promise<BoardFile> {
  const file = fileBoardPath(code);
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw) as BoardFile;
    if (parsed?.scores && Array.isArray(parsed.scores)) return parsed;
  } catch {
    /* new board */
  }
  return { schema: "fizz-level-leaderboard-0", scores: [] };
}

async function writeFileBoard(code: string, board: BoardFile): Promise<void> {
  const file = fileBoardPath(code);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(board, null, 2)}\n`, "utf8");
}

function rowFromDb(run: {
  username: string;
  points: number;
  accuracyPct: number | null;
  runPassed: boolean;
  runDurationMs: number | null;
  missCount: number;
  playedAt: Date;
}): LevelScoreRow {
  return {
    username: run.username,
    points: run.points,
    accuracyPct: run.accuracyPct,
    runPassed: run.runPassed,
    runDurationMs: run.runDurationMs,
    missCount: run.missCount,
    at: run.playedAt.toISOString(),
  };
}

async function readDatabaseBoard(code: string): Promise<LevelScoreRow[]> {
  const db = createDb();
  const levelCode = safeLevelCode(code);
  const rows = await db
    .select()
    .from(levelLeaderboardRuns)
    .where(eq(levelLeaderboardRuns.levelCode, levelCode));
  return sortRuns(rows.map(rowFromDb));
}

export async function listLevelLeaderboard(
  code: string,
): Promise<LevelScoreRow[]> {
  if (levelLeaderboardUsesDatabase()) {
    return readDatabaseBoard(code);
  }
  const board = await readFileBoard(code);
  return sortRuns(board.scores);
}

export async function appendLevelLeaderboardScore(
  code: string,
  entry: LevelScoreAppend,
): Promise<LevelScoreRow[]> {
  const safeUser = entry.username.trim().slice(0, 24) || "dusty";
  const safePoints = Math.max(0, Math.round(entry.points));
  const safeAccuracy = normalizeAccuracy(entry.accuracyPct);
  const safePassed = entry.runPassed;
  const safeDuration = normalizeDurationMs(entry.runDurationMs);
  const safeMisses = normalizeMissCount(entry.missCount);

  console.info("[level-leaderboard] save", {
    levelCode: safeLevelCode(code),
    username: safeUser,
    points: safePoints,
    accuracyPct: safeAccuracy,
    runPassed: safePassed,
    runDurationMs: safeDuration,
    missCount: safeMisses,
  });

  if (levelLeaderboardUsesDatabase()) {
    const db = createDb();
    const levelCode = safeLevelCode(code);
    const at = new Date();
    await db.insert(levelLeaderboardRuns).values({
      levelCode,
      username: safeUser,
      points: safePoints,
      accuracyPct: safeAccuracy,
      runPassed: safePassed,
      runDurationMs: safeDuration,
      missCount: safeMisses,
      playedAt: at,
    });
    return readDatabaseBoard(code);
  }

  const board = await readFileBoard(code);
  const next: LevelScoreRow = {
    username: safeUser,
    points: safePoints,
    accuracyPct: safeAccuracy,
    runPassed: safePassed,
    runDurationMs: safeDuration,
    missCount: safeMisses,
    at: new Date().toISOString(),
  };
  const merged = sortRuns([...board.scores, next]);
  await writeFileBoard(code, { ...board, scores: merged });
  return merged;
}

export async function clearLevelLeaderboard(code: string): Promise<void> {
  if (levelLeaderboardUsesDatabase()) {
    const db = createDb();
    await db
      .delete(levelLeaderboardRuns)
      .where(eq(levelLeaderboardRuns.levelCode, safeLevelCode(code)));
    return;
  }
  await writeFileBoard(code, {
    schema: "fizz-level-leaderboard-0",
    scores: [],
  });
}