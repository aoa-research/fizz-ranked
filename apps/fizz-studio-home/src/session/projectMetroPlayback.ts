/**
 * Transport-synced click lanes on the shared studio AudioContext:
 * - Waveform On → beat-grid metronome (BPM × clicks/beat)
 * - Each track with marker-clicks On → that track's markers + its own note/gain
 *
 * Single look-ahead timer (no session.subscribe storm). Late targets are marked
 * done without sounding so seek/loop can't spray ghost ticks.
 */
import { measureMarkerEditStore } from "./measureMarkerEditStore";
import {
  cancelPendingMetroClicks,
  ensureMetroAudioCtx,
  preloadMetroClickSamples,
  type ClickAudioRoute,
} from "./metroClickSounds";
import {
  metroClickIntervalMs,
  playMetroClick,
  playTrackClick,
  projectMetronomeStore,
  trackClickPrefs,
} from "./projectMetronomeStore";
import { sessionStore } from "./sessionStore";
import {
  makerDraftStore,
  trackMeasureTimeline,
} from "../workbench/makerDraftStore";
import { readLiveTransportMs } from "../media/transportLiveClock";
import {
  mediaSecToCtxTime,
  resumeStudioAudio,
} from "../media/studioAudioGraph";
import { isLevelHostMode, isLevelHostPath } from "../export/levelHostMode";
import { notationPlayStore } from "../workbench/play/notationPlayStore";

/**
 * Lookahead must cover click peak lead-in (some samples crest 100–200ms in)
 * plus scheduler wake, or peak-align clamps and the hit sounds late.
 */
const LOOKAHEAD_MS = 280;
/** Scheduler wake interval (ms). */
const SCHEDULER_MS = 25;
/** Only catch-up-fire if target is this close to the playhead (ms). */
const LATE_FIRE_SLACK_MS = 35;

/** Dedupe keys still in the lookahead pipeline. */
const scheduled = new Set<string>();
const lastTrackScrubMsByTrack = new Map<string, number>();
let lastWaveScrubMs = -1;
let running = false;
let unsubSession: (() => void) | null = null;
let schedulerTimer: number | null = null;

function trackMarkerAbsMs(trackId: string): number[] {
  const draft = makerDraftStore.getState();
  const track = draft.tracks.find((t) => t.id === trackId);
  if (!track) return [];

  const timeline = trackMeasureTimeline(track.measures, draft.bpmSeed);
  const out: number[] = [];

  for (const entry of timeline) {
    const id = entry.measure.measure_id;
    // Same composition timeline as board notes (not adapter window).
    const windowStart = entry.startMs;
    const markers = measureMarkerEditStore.markersFor(track.id, id);
    for (const mk of markers) {
      out.push(Math.round(windowStart + mk.relMs));
    }
  }

  out.sort((a, b) => a - b);
  const uniq: number[] = [];
  for (const ms of out) {
    if (uniq.length === 0 || uniq[uniq.length - 1] !== ms) uniq.push(ms);
  }
  return uniq;
}

function liveScrubMs(): number {
  return readLiveTransportMs();
}

/** Play modal count-in + run — clicks on playGain with run video. */
function playRunClickRoute(): ClickAudioRoute {
  const session = sessionStore.getState();
  const play = notationPlayStore.getState();
  if (
    play.open &&
    session.notationPlayOwnsClock &&
    (play.phase === "countdown" ||
      play.phase === "playing" ||
      play.phase === "failing")
  ) {
    return "play";
  }
  return "click";
}

function clearScheduleState(): void {
  scheduled.clear();
  lastTrackScrubMsByTrack.clear();
  lastWaveScrubMs = -1;
  cancelPendingMetroClicks();
}

/**
 * Schedule a click at targetMs. If AudioContext time is already past, only
 * sound when the target is near the playhead (just crossed) — otherwise mark
 * the key done silently (prevents seek/loop ghost bursts).
 */
function scheduleClick(
  key: string,
  targetMs: number,
  scrubMs: number,
  fire: (when?: number) => void,
): void {
  if (scheduled.has(key)) return;
  scheduled.add(key);

  const ctx = ensureMetroAudioCtx();
  if (!ctx) return;

  const when = mediaSecToCtxTime(targetMs / 1000, scrubMs);
  if (when == null) {
    if (Math.abs(targetMs - scrubMs) <= LATE_FIRE_SLACK_MS) fire();
    return;
  }
  if (when < ctx.currentTime - 0.004) {
    if (Math.abs(targetMs - scrubMs) <= LATE_FIRE_SLACK_MS) fire();
    return;
  }
  fire(when);
}

function tickWaveformMetro(scrubMs: number): void {
  const metro = projectMetronomeStore.getState();
  if (!metro.enabled || !metro.soundEnabled) {
    lastWaveScrubMs = scrubMs;
    return;
  }

  const bpm = makerDraftStore.getState().bpmSeed;
  const intervalMs = Math.max(1, metroClickIntervalMs(bpm, metro.clicksPerBeat));
  const prev = lastWaveScrubMs;
  lastWaveScrubMs = scrubMs;

  if (prev >= 0 && scrubMs < prev - 2) {
    // Loop / seek backward — drop beat keys + pending voices.
    for (const key of [...scheduled]) {
      if (key.startsWith("beat:")) scheduled.delete(key);
    }
    cancelPendingMetroClicks();
  }

  const fromClick = Math.floor(Math.max(0, scrubMs - 2) / intervalMs);
  const toClick = Math.floor((scrubMs + LOOKAHEAD_MS) / intervalMs);
  const route = playRunClickRoute();
  for (let c = fromClick; c <= toClick; c++) {
    const targetMs = c * intervalMs;
    if (targetMs < scrubMs - LATE_FIRE_SLACK_MS) continue;
    scheduleClick(`beat:${c}`, targetMs, scrubMs, (when) =>
      playMetroClick(false, { when, route }),
    );
  }
}

function tickOneTrackMarkers(trackId: string, scrubMs: number): void {
  const metro = projectMetronomeStore.getState();
  if (!metro.soundEnabled) return;
  const prefs = trackClickPrefs(trackId);
  if (!prefs.enabled) {
    lastTrackScrubMsByTrack.set(trackId, scrubMs);
    return;
  }

  const markers = trackMarkerAbsMs(trackId);
  const prev = lastTrackScrubMsByTrack.get(trackId);
  lastTrackScrubMsByTrack.set(trackId, scrubMs);

  // First arm after reset: still schedule lookahead (don't skip t≈0 markers).
  if (prev == null) {
    /* fall through */
  } else if (scrubMs < prev - 2) {
    for (const key of [...scheduled]) {
      if (key.startsWith(`mk:${trackId}:`)) scheduled.delete(key);
    }
    cancelPendingMetroClicks();
    return;
  }

  const lo = scrubMs - LATE_FIRE_SLACK_MS;
  const hi = scrubMs + LOOKAHEAD_MS;
  const route = playRunClickRoute();
  let armed = 0;
  for (const ms of markers) {
    if (ms < lo) continue;
    if (ms > hi) break;
    scheduleClick(`mk:${trackId}:${ms}`, ms, scrubMs, (when) =>
      playTrackClick(trackId, { when, route }),
    );
    armed += 1;
    if (armed >= 12) break;
  }
}

function tickTrackMarkers(scrubMs: number): void {
  for (const track of makerDraftStore.getState().tracks) {
    tickOneTrackMarkers(track.id, scrubMs);
  }
}

function prunePastKeys(scrubMs: number): void {
  if (scheduled.size < 64) return;
  for (const key of [...scheduled]) {
    if (key.startsWith("beat:")) {
      const n = Number(key.slice(5));
      if (!Number.isFinite(n)) continue;
      const bpm = makerDraftStore.getState().bpmSeed;
      const metro = projectMetronomeStore.getState();
      const intervalMs = Math.max(
        1,
        metroClickIntervalMs(bpm, metro.clicksPerBeat),
      );
      if (n * intervalMs < scrubMs - 2000) scheduled.delete(key);
      continue;
    }
    if (key.startsWith("mk:")) {
      const ms = Number(key.slice(key.lastIndexOf(":") + 1));
      if (Number.isFinite(ms) && ms < scrubMs - 2000) scheduled.delete(key);
      continue;
    }
  }
}

function metroClockActive(): boolean {
  const session = sessionStore.getState();
  if (session.measureTakeOwnsClock) return false;
  if (
    session.transportPlaying &&
    !session.notationPlayOwnsClock
  ) {
    return true;
  }
  const play = notationPlayStore.getState();
  return (
    play.open &&
    session.notationPlayOwnsClock &&
    (play.phase === "countdown" ||
      play.phase === "playing" ||
      play.phase === "failing")
  );
}

function tickScheduler(): void {
  if (isLevelHostMode() || isLevelHostPath()) {
    clearScheduleState();
    return;
  }
  // Demo play: never auto-schedule — cancel any pending Web Audio clicks.
  if (notationPlayStore.blocksMetroClicks()) {
    clearScheduleState();
    return;
  }
  if (!metroClockActive()) {
    return;
  }
  const scrubMs = liveScrubMs();
  tickWaveformMetro(scrubMs);
  tickTrackMarkers(scrubMs);
  prunePastKeys(scrubMs);
}

/** React to play/stop only — not every scrubUs frame. */
function onSessionChrome(): void {
  if (!metroClockActive()) {
    clearScheduleState();
  }
}

function ensureScheduler(): void {
  if (schedulerTimer != null) return;
  schedulerTimer = window.setInterval(tickScheduler, SCHEDULER_MS);
}

function clearScheduler(): void {
  if (schedulerTimer != null) {
    window.clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}

/** Start listening; idempotent. Call once from TransportClock mount. */
export function startProjectMetroPlayback(): void {
  if (running) return;
  running = true;
  void preloadMetroClickSamples();
  void resumeStudioAudio();
  unsubSession = sessionStore.subscribe(onSessionChrome);
  ensureScheduler();
}

export function stopProjectMetroPlayback(): void {
  unsubSession?.();
  unsubSession = null;
  running = false;
  clearScheduleState();
  clearScheduler();
}

export function resetProjectMetroBeatIndex(): void {
  clearScheduleState();
}
