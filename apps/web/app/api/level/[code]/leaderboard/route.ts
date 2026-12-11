import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ScoreRow = {
  username: string;
  points: number;
  accuracyPct?: number | null;
  at: string;
};

type BoardFile = {
  schema: "fizz-level-leaderboard-0";
  scores: ScoreRow[];
};

function boardPath(code: string): string {
  const safe = code.replace(/[^a-z0-9-]/gi, "").toLowerCase();
  return path.join(
    process.cwd(),
    "data",
    "level-leaderboards",
    `${safe || "level"}.json`,
  );
}

function normalizeAccuracy(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n * 100) / 100));
}

async function readBoard(code: string): Promise<BoardFile> {
  const file = boardPath(code);
  try {
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw) as BoardFile;
    if (parsed?.scores && Array.isArray(parsed.scores)) return parsed;
  } catch {
    /* new board */
  }
  return { schema: "fizz-level-leaderboard-0", scores: [] };
}

function sortRuns(scores: ScoreRow[]): ScoreRow[] {
  return [...scores].sort(
    (a, b) => b.points - a.points || b.at.localeCompare(a.at),
  );
}

async function writeBoard(code: string, board: BoardFile): Promise<void> {
  const file = boardPath(code);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(board, null, 2)}\n`, "utf8");
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const board = await readBoard(code);
  return NextResponse.json({ scores: sortRuns(board.scores) });
}

/** Clear stored scores (dev / admin reset). */
export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const empty: BoardFile = { schema: "fizz-level-leaderboard-0", scores: [] };
  await writeBoard(code, empty);
  return NextResponse.json({ scores: [] });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  let body: { username?: string; points?: number; accuracyPct?: number | null };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const username = (body.username ?? "dusty").trim().slice(0, 24) || "dusty";
  const points = Math.max(0, Math.round(Number(body.points) || 0));
  const accuracyPct = normalizeAccuracy(body.accuracyPct);

  const board = await readBoard(code);
  const next: ScoreRow = {
    username,
    points,
    accuracyPct,
    at: new Date().toISOString(),
  };
  const merged = sortRuns([...board.scores, next]);
  await writeBoard(code, { ...board, scores: merged });
  return NextResponse.json({ scores: merged });
}