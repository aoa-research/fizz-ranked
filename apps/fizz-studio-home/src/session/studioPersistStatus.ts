/** Live autosave health — no Save buttons; cloud = clean, × = failed. */
import { useSyncExternalStore } from "react";
import { logger } from "../logging/logger";

export type PersistPhase = "clean" | "error";

type State = {
  phase: PersistPhase;
  detail: string | null;
  atMs: number;
};

/** Per-channel last outcome — aggregate ☁ only when every known channel is ok. */
const channelOk = new Map<string, boolean>();
const channelErr = new Map<string, string>();

let state: State = { phase: "clean", detail: null, atMs: 0 };
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function recompute(atMs = Date.now()) {
  const failed: string[] = [];
  for (const [ch, ok] of channelOk) {
    if (!ok) failed.push(`${ch}: ${channelErr.get(ch) ?? "failed"}`);
  }
  if (failed.length === 0) {
    state = { phase: "clean", detail: null, atMs };
  } else {
    state = {
      phase: "error",
      detail: failed.join(" · "),
      atMs,
    };
  }
  emit();
}

export const studioPersistStatus = {
  getState(): State {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  ok(channel: string) {
    channelOk.set(channel, true);
    channelErr.delete(channel);
    logger.info("persist", `ok:${channel}`);
    recompute();
  },
  fail(channel: string, err: string) {
    channelOk.set(channel, false);
    channelErr.set(channel, err);
    logger.error("persist", `fail:${channel}`, { err });
    recompute();
  },
};

export function useStudioPersistStatus() {
  return useSyncExternalStore(
    studioPersistStatus.subscribe,
    () => studioPersistStatus.getState(),
    () => studioPersistStatus.getState(),
  );
}

/** Write JSON to localStorage and report health. */
export function persistJson(
  channel: string,
  key: string,
  value: unknown,
): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    studioPersistStatus.ok(channel);
    return true;
  } catch (e) {
    studioPersistStatus.fail(
      channel,
      e instanceof Error ? e.message : String(e),
    );
    return false;
  }
}

/**
 * Write draft + markers together. Cloud chip stays × if either write fails
 * (avoids “markers saved, notes lost” looking like a clean ☁).
 */
export function persistJsonAll(
  parts: ReadonlyArray<{ channel: string; key: string; value: unknown }>,
): boolean {
  let allOk = true;
  for (const p of parts) {
    if (!persistJson(p.channel, p.key, p.value)) allOk = false;
  }
  return allOk;
}
