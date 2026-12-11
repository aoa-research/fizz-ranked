import type { PlayKeyId } from "../session/projectMetronomeStore";
import { useSyncExternalStore } from "react";

export const LANE_KEY_COOKIE = "fizz_level_lane_keys";
const MAX_AGE_SEC = 400 * 24 * 60 * 60;

type Snap = { v: 1; lane0: string; lane1: string };

const DEFAULTS: [string, string] = ["f", "j"];

let bindings: [string, string] = [...DEFAULTS];
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function normalizeBindingKey(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (t === " ") return " ";
  if (t.length === 1) return t.toLowerCase();
  if (t === "Space") return " ";
  return null;
}

function readCookie(): [string, string] | null {
  if (typeof document === "undefined") return null;
  const prefix = `${LANE_KEY_COOKIE}=`;
  const chunk = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(prefix));
  if (!chunk) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(chunk.slice(prefix.length))) as Snap;
    if (parsed?.v !== 1) return null;
    const a = normalizeBindingKey(parsed.lane0);
    const b = normalizeBindingKey(parsed.lane1);
    if (!a || !b) return null;
    return [a, b];
  } catch {
    return null;
  }
}

export function persistLaneKeyBindingsCookie(keys: [string, string]): void {
  if (typeof document === "undefined") return;
  const snap: Snap = { v: 1, lane0: keys[0], lane1: keys[1] };
  const value = encodeURIComponent(JSON.stringify(snap));
  document.cookie = `${LANE_KEY_COOKIE}=${value}; path=/; max-age=${MAX_AGE_SEC}; samesite=lax`;
}

export function restoreLaneKeyBindingsFromCookie(): void {
  const from = readCookie();
  if (!from) {
    bindings = [...DEFAULTS];
    return;
  }
  bindings = from;
}

/** Sound prefs slot — lane 0 → f, lane 1 → j. */
export function playKeyIdForLane(lane: number): PlayKeyId {
  return lane === 0 ? "f" : "j";
}

export function laneIndexForKeyboard(raw: string): number | null {
  const k = normalizeBindingKey(raw);
  if (!k) return null;
  if (bindings[0] === k) return 0;
  if (bindings[1] === k) return 1;
  return null;
}

export function displayKeyForLane(lane: number): string {
  const k = bindings[lane] ?? DEFAULTS[lane] ?? "?";
  if (k === " ") return "Space";
  return k.toUpperCase();
}

export function getLaneKeyBindings(): readonly [string, string] {
  return bindings;
}

export function subscribeLaneKeyBindings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLaneKeyBindings(): readonly [string, string] {
  return useSyncExternalStore(
    subscribeLaneKeyBindings,
    getLaneKeyBindings,
    getLaneKeyBindings,
  );
}

export function setLaneKeyBinding(lane: 0 | 1, rawKey: string): boolean {
  const k = normalizeBindingKey(rawKey);
  if (!k) return false;
  const next: [string, string] = [...bindings];
  const other: 0 | 1 = lane === 0 ? 1 : 0;
  if (next[other] === k) next[other] = next[lane];
  next[lane] = k;
  bindings = next;
  persistLaneKeyBindingsCookie(bindings);
  emit();
  return true;
}

export function formatKeyLabel(raw: string): string {
  const k = normalizeBindingKey(raw);
  if (!k) return "?";
  if (k === " ") return "Space";
  return k.toUpperCase();
}