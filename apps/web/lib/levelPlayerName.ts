/** Arcade / leaderboard display name — cookie-backed on level play. */

export const LEVEL_PLAYER_COOKIE = "fizz_level_player";
const MAX_AGE_SEC = 400 * 24 * 60 * 60;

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

type CookieSnap = { v: 1; name: string };

export function parseLevelPlayerCookie(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as CookieSnap;
    if (parsed?.v !== 1 || typeof parsed.name !== "string") return null;
    return sanitizeLevelPlayerName(parsed.name);
  } catch {
    try {
      const parsed = JSON.parse(raw) as CookieSnap;
      if (parsed?.v !== 1 || typeof parsed.name !== "string") return null;
      return sanitizeLevelPlayerName(parsed.name);
    } catch {
      return null;
    }
  }
}

export function resolvePlayerName(opts: {
  query: PlayerNameQuery;
  cookieValue?: string | null;
}): string {
  const fromQuery = playerNameFromQuery(opts.query);
  if (fromQuery) return fromQuery;
  const fromCookie = parseLevelPlayerCookie(opts.cookieValue ?? undefined);
  if (fromCookie) return fromCookie;
  return "dusty";
}

export function levelPlayerCookieHeaderValue(name: string): string {
  const snap: CookieSnap = { v: 1, name: sanitizeLevelPlayerName(name) };
  return encodeURIComponent(JSON.stringify(snap));
}

export function writeLevelPlayerNameCookie(name: string): void {
  if (typeof document === "undefined") return;
  const value = levelPlayerCookieHeaderValue(name);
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

/** Query param wins; persists to cookie when present. */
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