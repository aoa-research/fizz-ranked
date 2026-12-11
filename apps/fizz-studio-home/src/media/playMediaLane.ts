/**
 * Isolated notation-play audio — same desk video element + playGain bus.
 * Clock authority while playing/failing: HTMLMediaElement.currentTime → playScrubUs.
 */
import {
  notationPlayStore,
  playRunAutoFailOnBurnCap,
  shouldFailForBurnStrikes,
} from "../workbench/play/notationPlayStore";
import { sessionStore } from "../session/sessionStore";
import {
  connectMediaElementToPlayGain,
  ensureStudioAudio,
  resumeStudioAudio,
  setStudioMediaGain,
  setStudioPlayGain,
} from "./studioAudioGraph";

let playEl: HTMLMediaElement | null = null;
let clockRaf = 0;
let countInRaf = 0;
let bridgeRaf = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitMediaRolling(el: HTMLMediaElement, maxMs = 480): Promise<boolean> {
  const t0 = performance.now();
  while (performance.now() - t0 < maxMs) {
    if (!el.paused && el.readyState >= 2) return true;
    await sleep(16);
  }
  return !el.paused;
}

function setMediaTime(el: HTMLMediaElement, sec: number) {
  const t = Math.max(0, sec);
  try {
    el.currentTime = t;
  } catch {
    /* */
  }
}

function waitSeeked(el: HTMLMediaElement, sec: number): Promise<void> {
  return new Promise((resolve) => {
    const apply = () => {
      setMediaTime(el, sec);
      if (el.readyState >= 2 && Math.abs(el.currentTime - sec) < 0.02) {
        resolve();
        return;
      }
      const onSeeked = () => {
        el.removeEventListener("seeked", onSeeked);
        resolve();
      };
      el.addEventListener("seeked", onSeeked);
      window.setTimeout(() => {
        el.removeEventListener("seeked", onSeeked);
        resolve();
      }, 120);
    };
    apply();
  });
}

export function playCountInBridgeActive(): boolean {
  return bridgeRaf !== 0;
}

export function stopPlayBridge(): void {
  if (bridgeRaf) cancelAnimationFrame(bridgeRaf);
  bridgeRaf = 0;
}

/** Route desk author video into playGain (reuses studio media source). */
export function bindPlayMediaElement(el: HTMLMediaElement | null): void {
  if (!el) {
    if (playEl) connectMediaElementToPlayGain(playEl, false);
    playEl = null;
    return;
  }
  playEl = el;
  ensureStudioAudio();
  connectMediaElementToPlayGain(el, true);
  try {
    el.volume = 1;
    el.muted = false;
  } catch {
    /* */
  }
}

export function stopPlayClock(): void {
  if (clockRaf) cancelAnimationFrame(clockRaf);
  clockRaf = 0;
}

export function stopPlayCountInClock(): void {
  if (countInRaf) cancelAnimationFrame(countInRaf);
  countInRaf = 0;
}

/**
 * Wall clock: −preroll → −bridge. Then media bridge (muted): scrub tracks
 * currentTime − bridge until downbeat; onDownbeat runs with media at source t=0.
 */
export function startPlayCountInClock(
  prerollUs: number,
  bridgeMs: number,
  onDownbeat: () => void,
): void {
  stopPlayCountInClock();
  stopPlayBridge();
  const startUs = -Math.max(0, prerollUs);
  const totalWallMs = Math.max(1, Math.round((-startUs) / 1000));
  const bridge = Math.max(0, Math.min(bridgeMs, totalWallMs - 1));
  const wallApproachMs = Math.max(1, totalWallMs - bridge);
  const bridgeUs = Math.round(bridge * 1000);
  const t0 = performance.now();
  notationPlayStore.setPlayScrubUsThrottled(startUs, true);

  const tick = () => {
    if (notationPlayStore.getState().phase !== "countdown") {
      stopPlayCountInClock();
      return;
    }
    const elapsed = performance.now() - t0;
    if (elapsed < wallApproachMs) {
      const us = Math.floor(startUs + elapsed * 1000);
      const cap = bridgeUs > 0 ? -bridgeUs : -1;
      notationPlayStore.setPlayScrubUsThrottled(Math.min(cap, us));
      countInRaf = requestAnimationFrame(tick);
      return;
    }
    stopPlayCountInClock();
    if (bridgeUs > 0) {
      void startPlayDownbeatBridge(bridgeUs, onDownbeat);
    } else {
      notationPlayStore.setPlayScrubUs(0);
      onDownbeat();
    }
  };
  countInRaf = requestAnimationFrame(tick);
}

/**
 * Muted decode/play for bridgeMs — chart scrub follows video; seek back to 0 at go.
 */
async function startPlayDownbeatBridge(
  bridgeUs: number,
  onDownbeat: () => void,
): Promise<void> {
  stopPlayBridge();
  const el = playEl;
  const bridgeMs = bridgeUs / 1000;
  if (!el || bridgeMs <= 0) {
    notationPlayStore.setPlayScrubUs(0);
    onDownbeat();
    return;
  }

  notationPlayStore.setPlayScrubUs(-bridgeUs);

  let playing = false;
  try {
    if (!el.paused) el.pause();
    await waitSeeked(el, 0);
    el.muted = true;
    await resumeStudioAudio();
    setStudioPlayGain(1);
    try {
      await el.play();
    } catch {
      /* */
    }
    playing = await waitMediaRolling(el, 480);
  } catch {
  // fall through — downbeat via wall timeout
  }

  const started = performance.now();

  const finishDownbeat = () => {
    stopPlayBridge();
    const target = playEl ?? el;
    try {
      if (target && !target.paused) target.pause();
    } catch {
      /* */
    }
    void waitSeeked(target ?? el, 0).then(() => {
      try {
        if (target) target.muted = false;
      } catch {
        /* */
      }
      notationPlayStore.setPlayScrubUs(0);
      onDownbeat();
    });
  };

  const tick = () => {
    if (notationPlayStore.getState().phase !== "countdown") {
      stopPlayBridge();
      return;
    }
    const cur = playEl ?? el;
    if (!cur) {
      finishDownbeat();
      return;
    }

    if (playing && !cur.paused && Number.isFinite(cur.currentTime)) {
      const us = Math.floor(cur.currentTime * 1_000_000) - bridgeUs;
      notationPlayStore.setPlayScrubUsThrottled(us);
      if (cur.currentTime * 1000 >= bridgeMs - 1) {
        finishDownbeat();
        return;
      }
    } else if (performance.now() - started > bridgeMs + 900) {
      finishDownbeat();
      return;
    }

    bridgeRaf = requestAnimationFrame(tick);
  };
  bridgeRaf = requestAnimationFrame(tick);
}

/** Pause and rewind author video so the next Space/play start is not stuck at end-of-run. */
export function rewindPlayMediaForLobby(): void {
  stopPlayCountInClock();
  stopPlayBridge();
  stopPlayClock();
  try {
    playEl?.pause();
  } catch {
    /* */
  }
  if (playEl) setMediaTime(playEl, 0);
}

/** Tear down isolated play AV; desk scrub/transport restored separately. */
export function releasePlaySession(): void {
  stopPlayCountInClock();
  stopPlayBridge();
  stopPlayClock();
  pausePlayPlayback();
  if (playEl) connectMediaElementToPlayGain(playEl, false);
  setStudioPlayGain(0);
  sessionStore.setState({ notationPlayOwnsClock: false });
  setStudioMediaGain(1);
  notationPlayStore.endIsolation();
}

/** Prime element.play() while the user gesture is still valid (before count-in wait). */
export async function primePlayMediaForRun(): Promise<void> {
  const el = playEl;
  if (!el) return;
  try {
    await resumeStudioAudio();
    setStudioPlayGain(1);
    el.muted = false;
    await Promise.race([el.play(), sleep(400)]);
    if (!el.paused) el.pause();
    setMediaTime(el, 0);
  } catch {
    /* blocked — retry at go */
  }
}

export function pausePlayPlayback(): void {
  stopPlayClock();
  stopPlayBridge();
  try {
    playEl?.pause();
  } catch {
    /* */
  }
}

export function setPlayPlaybackRate(rate: number): void {
  const r = Math.max(0.12, Math.min(2, rate));
  try {
    if (playEl) playEl.playbackRate = r;
  } catch {
    /* */
  }
}

function playClockActive(): boolean {
  const ph = notationPlayStore.getState().phase;
  return ph === "playing" || ph === "failing";
}

/** Media element position (µs) — play clock source of truth. */
export function readPlayMediaPositionUs(): number {
  const el = playEl;
  if (el && Number.isFinite(el.currentTime)) {
    return Math.max(0, Math.floor(el.currentTime * 1_000_000));
  }
  return notationPlayStore.getState().playScrubUs;
}

/**
 * Seek to playScrubUs, play, resolve when the element is actually rolling.
 * Call startPlayClock only after this returns true.
 */
export async function startPlayAudible(): Promise<boolean> {
  const el = playEl;
  if (!el) return false;

  const us = notationPlayStore.getState().playScrubUs;
  const sec = Math.max(0, us / 1_000_000);
  try {
    if (!el.paused) el.pause();
    await waitSeeked(el, sec);
    await resumeStudioAudio();
    setStudioPlayGain(1);
    el.muted = false;
    try {
      await el.play();
    } catch {
      return false;
    }
    return waitMediaRolling(el);
  } catch {
    return false;
  }
}

function tickPlayClock(maxUs: number): void {
  const el = playEl;
  if (!playClockActive()) {
    stopPlayClock();
    return;
  }

  if (!el || el.paused) {
    clockRaf = requestAnimationFrame(() => tickPlayClock(maxUs));
    return;
  }

  const us = Math.max(0, Math.floor(el.currentTime * 1_000_000));

  if (us >= maxUs) {
    try {
      el.pause();
    } catch {
      /* */
    }
    notationPlayStore.setPlayScrubUs(maxUs);
    stopPlayClock();
    const snap = notationPlayStore.getState();
    if (snap.phase === "failing" || snap.phase === "failed") {
      return;
    }
    if (shouldFailForBurnStrikes(snap.burnStrikes) && snap.phase === "playing") {
      notationPlayStore.beginFailSequence();
      return;
    }
    if (
      playRunAutoFailOnBurnCap() &&
      snap.runHud.points === 0 &&
      snap.runHud.misses > 0 &&
      snap.phase === "playing"
    ) {
      notationPlayStore.beginFailSequence();
      return;
    }
    notationPlayStore.setPhase("finished", null);
    return;
  }

  notationPlayStore.setPlayScrubUsThrottled(us);
  clockRaf = requestAnimationFrame(() => tickPlayClock(maxUs));
}

/** Start after startPlayAudible() succeeds — drives playScrubUs from media. */
export function startPlayClock(maxUs: number): void {
  stopPlayClock();
  clockRaf = requestAnimationFrame(() => tickPlayClock(maxUs));
}