/**
 * Browser-level F/J click defaults — cookie (survives level-host LS wipe).
 * Not prefixed with fizz. so clearLevelHostDeskMedia does not touch it.
 */
import { isLevelHostMode, isLevelHostPath } from "./levelHostMode";
import type { PlayKeyOverride } from "../session/projectMetronomeStore";
import { projectMetronomeStore } from "../session/projectMetronomeStore";
import { restoreLaneKeyBindingsFromCookie } from "./levelLaneKeyBindings";

const COOKIE_NAME = "fizz_level_play_keys";
const MAX_AGE_SEC = 400 * 24 * 60 * 60;

type Snap = {
  v: 1;
  f: PlayKeyOverride;
  j: PlayKeyOverride;
};

function levelHostActive(): boolean {
  return isLevelHostMode() || isLevelHostPath();
}

function readCookie(): Snap | null {
  if (typeof document === "undefined") return null;
  const prefix = `${COOKIE_NAME}=`;
  const chunk = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(prefix));
  if (!chunk) return null;
  try {
    const raw = decodeURIComponent(chunk.slice(prefix.length));
    const parsed = JSON.parse(raw) as Snap;
    if (parsed?.v !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistLevelPlayKeysCookie(
  f: PlayKeyOverride,
  j: PlayKeyOverride,
): void {
  if (typeof document === "undefined") return;
  const snap: Snap = { v: 1, f, j };
  const value = encodeURIComponent(JSON.stringify(snap));
  document.cookie = `${COOKIE_NAME}=${value}; path=/; max-age=${MAX_AGE_SEC}; samesite=lax`;
}

/** First visit on level host (no `fizz_level_play_keys` cookie). */
const LEVEL_HOST_DEFAULT_F: PlayKeyOverride = { clickSound: "keyboard" };
/** Lane 2: Check tick + volume step 4 (0.45). */
const LEVEL_HOST_DEFAULT_J: PlayKeyOverride = {
  clickSound: "check",
  soundGain: 0.45,
};

function applyLevelHostDefaultPlayKeys(): void {
  projectMetronomeStore.setPlayKeyPrefs("f", LEVEL_HOST_DEFAULT_F);
  projectMetronomeStore.setPlayKeyPrefs("j", LEVEL_HOST_DEFAULT_J);
}

export function restoreLevelPlayKeysFromCookie(): void {
  if (!levelHostActive()) return;
  restoreLaneKeyBindingsFromCookie();
  const snap = readCookie();
  if (!snap) {
    applyLevelHostDefaultPlayKeys();
    return;
  }
  if (snap.f && Object.keys(snap.f).length) {
    projectMetronomeStore.setPlayKeyPrefs("f", snap.f);
  }
  if (snap.j && Object.keys(snap.j).length) {
    projectMetronomeStore.setPlayKeyPrefs("j", snap.j);
  }
}

/** Call after mutating F/J prefs on level host (avoids re-entry during restore). */
export function snapshotLevelPlayKeysToCookie(): void {
  if (!levelHostActive()) return;
  const { playKeys } = projectMetronomeStore.getState();
  persistLevelPlayKeysCookie(playKeys.f, playKeys.j);
}
