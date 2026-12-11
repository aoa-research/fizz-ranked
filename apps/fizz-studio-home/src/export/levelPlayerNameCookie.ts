/** Same contract as apps/web/lib/levelPlayerName.ts (level-host iframe). */

export const LEVEL_PLAYER_COOKIE = "fizz_level_player";
const MAX_AGE_SEC = 400 * 24 * 60 * 60;

type CookieSnap = { v: 1; name: string };

export type PlayerNameQuery = {
  useri?: string | null;
  user?: string | null;
  userid?: string | null;
};

export function sanitizeLevelPlayerName(raw: string): string {
  const t = raw.trim().slice(0, 24);
  return t || "dusty";
}

export function playerNameFromQuery(q: PlayerNameQuery): string | null {
  const raw =
    q.useri?.trim() || q.userid?.trim() || q.user?.trim() || "";
  if (!raw) return null;
  return sanitizeLevelPlayerName(raw);
}

function parseLevelPlayerCookie(raw: string): string | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as CookieSnap;
    if (parsed?.v !== 1 || typeof parsed.name !== "string") return null;
    return sanitizeLevelPlayerName(parsed.name);
  } catch {
    return null;
  }
}

export function writeLevelPlayerNameCookie(name: string): void {
  if (typeof document === "undefined") return;
  const snap: CookieSnap = {
    v: 1,
    name: sanitizeLevelPlayerName(name),
  };
  const value = encodeURIComponent(JSON.stringify(snap));
  document.cookie = `${LEVEL_PLAYER_COOKIE}=${value}; path=/; max-age=${MAX_AGE_SEC}; samesite=lax`;
}

export function readLevelPlayerNameCookie(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${LEVEL_PLAYER_COOKIE}=`;
  const chunk = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(prefix));
  if (!chunk) return null;
  return parseLevelPlayerCookie(chunk.slice(prefix.length));
}

export function resolveLevelPlayerNameClient(
  q: PlayerNameQuery,
): string {
  const fromQuery = playerNameFromQuery(q);
  if (fromQuery) {
    writeLevelPlayerNameCookie(fromQuery);
    return fromQuery;
  }
  return readLevelPlayerNameCookie() ?? "dusty";
}

export function resolveLevelPlayerNameFromSearchParams(
  params: URLSearchParams,
): string {
  return resolveLevelPlayerNameClient({
    useri: params.get("useri"),
    user: params.get("user"),
    userid: params.get("userid"),
  });
}