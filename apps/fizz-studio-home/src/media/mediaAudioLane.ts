/**
 * Session media element as transport clock + audible lane (Alpha host playback only).
 * Single owner for play/pause/seek on the bound author video element.
 * Heard audio routes through studioAudioGraph (shared with metro clicks).
 */
import { playbackLoopWindow, sessionStore } from "../session/sessionStore";
import {
  endScrubGesture,
  playScrubGrain,
  prefireScrubBuffer,
  stopScrubGrain,
} from "./scrubAudioLane";
import {
  attachMediaElement,
  ensureStudioAudio,
  resumeStudioAudio,
  setStudioMediaGain,
} from "./studioAudioGraph";

let bound: HTMLMediaElement | null = null;
/** Letterbox blur plate — same coalesced seek as foreground (no dual thrash). */
let companion: HTMLMediaElement | null = null;
let clockRaf = 0;
let playInFlight: Promise<boolean> | null = null;

/** Scrub picture: latest-wins, one seek in flight, rAF-coalesced. */
let scrubSeekInFlight = false;
let scrubPendingSec: number | null = null;
let scrubLastAppliedSec = -1;
let scrubSeekRaf = 0;
let scrubSeekTimeout = 0;

export function bindMediaElement(el: HTMLMediaElement | null) {
  bound = el;
  if (!el) {
    stopMediaClock();
    cancelScrubPictureSeek();
    attachMediaElement(null);
    return;
  }
  ensureStudioAudio();
  attachMediaElement(el);
}

/** Bind blur/bg video so scrub seeks both plates together. */
export function bindCompanionMedia(el: HTMLMediaElement | null) {
  companion = el;
}

export function hasBoundMedia(): boolean {
  return bound != null;
}

export function readPositionUs(): number {
  if (!bound) return sessionStore.getState().scrubUs;
  return Math.floor(bound.currentTime * 1_000_000);
}

function setMediaTime(el: HTMLMediaElement, sec: number) {
  const t = Math.max(0, sec);
  const fast = el as HTMLMediaElement & { fastSeek?: (s: number) => void };
  try {
    if (typeof fast.fastSeek === "function") {
      fast.fastSeek(t);
      return;
    }
  } catch {
    /* fall through */
  }
  try {
    el.currentTime = t;
  } catch {
    /* metadata / seek race */
  }
}

function cancelScrubPictureSeek() {
  if (scrubSeekRaf) {
    cancelAnimationFrame(scrubSeekRaf);
    scrubSeekRaf = 0;
  }
  if (scrubSeekTimeout) {
    window.clearTimeout(scrubSeekTimeout);
    scrubSeekTimeout = 0;
  }
  scrubSeekInFlight = false;
  scrubPendingSec = null;
}

function applyPictureTime(sec: number) {
  if (bound && bound.readyState >= 1) setMediaTime(bound, sec);
  if (companion && companion.readyState >= 1) setMediaTime(companion, sec);
  scrubLastAppliedSec = sec;
}

function flushScrubPictureSeek() {
  const el = bound;
  if (!el || scrubPendingSec == null) return;
  if (scrubSeekInFlight) return;

  const sec = scrubPendingSec;
  scrubPendingSec = null;
  if (Math.abs(scrubLastAppliedSec - sec) < 0.012) return;

  scrubSeekInFlight = true;
  const finish = () => {
    if (!scrubSeekInFlight) return;
    scrubSeekInFlight = false;
    if (scrubSeekTimeout) {
      window.clearTimeout(scrubSeekTimeout);
      scrubSeekTimeout = 0;
    }
    el.removeEventListener("seeked", onSeeked);
    // Lock companion to exact fg frame after seek settles.
    if (bound && companion && companion.readyState >= 1) {
      try {
        if (Math.abs(companion.currentTime - bound.currentTime) > 0.01) {
          setMediaTime(companion, bound.currentTime);
        }
      } catch {
        /* */
      }
    }
    scrubLastAppliedSec = bound?.currentTime ?? sec;
    if (scrubPendingSec != null) {
      scrubSeekRaf = requestAnimationFrame(() => {
        scrubSeekRaf = 0;
        flushScrubPictureSeek();
      });
    }
  };
  const onSeeked = () => finish();
  el.addEventListener("seeked", onSeeked);
  scrubSeekTimeout = window.setTimeout(finish, 90);
  applyPictureTime(sec);
}

/** Coalesce scrub picture seeks — audio grains stay immediate. */
function scheduleScrubPictureSeek(us: number) {
  scrubPendingSec = Math.max(0, us / 1_000_000);
  if (scrubSeekInFlight) return;
  if (scrubSeekRaf) return;
  scrubSeekRaf = requestAnimationFrame(() => {
    scrubSeekRaf = 0;
    flushScrubPictureSeek();
  });
}

function waitSeeked(el: HTMLMediaElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(el.currentTime - targetSec) < 0.04) {
      resolve();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener("seeked", onSeeked);
      window.clearTimeout(timer);
      resolve();
    };
    const onSeeked = () => finish();
    el.addEventListener("seeked", onSeeked);
    const timer = window.setTimeout(finish, 280);
    setMediaTime(el, targetSec);
    if (companion && companion.readyState >= 1) {
      setMediaTime(companion, targetSec);
    }
  });
}

export function seekToUs(
  us: number,
  force = false,
  opts: { grain?: boolean } = {},
) {
  const el = bound;
  if (!el) return;
  const target = Math.max(0, us / 1_000_000);
  if (!Number.isFinite(target)) return;
  const wantGrain = opts.grain !== false;

  const playing = sessionStore.getState().transportPlaying && !el.paused;
  if (playing) {
    // Transport: only hard-correct large drift (no scrub coalescer).
    if (Math.abs(el.currentTime - target) > (force ? 0.08 : 0.15)) {
      setMediaTime(el, target);
      if (companion && companion.readyState >= 1) setMediaTime(companion, target);
    }
    return;
  }

  // Idle scrub: coalesce picture; fire grains when forced (unless silent seek).
  if (force || Math.abs(el.currentTime - target) > 0.02) {
    scheduleScrubPictureSeek(us);
  }
  if (wantGrain && force && (el.paused || el.ended)) {
    playScrubGrain(us);
  }
}

/** Soft output gain (0…1). Prefer this over pause() to keep autoplay engagement. */
export function setMediaOutputGain(gain: number) {
  setStudioMediaGain(gain);
  const el = bound;
  if (!el) return;
  // Keep element at unity when routed; graph mediaGain is the duck.
  try {
    el.volume = 1;
  } catch {
    /* ignore */
  }
}

/** Release scrub shuttle/jog (pointer up) — flush final picture frame. */
export function endMediaScrub() {
  endScrubGesture();
  if (scrubPendingSec != null && !scrubSeekInFlight) {
    applyPictureTime(scrubPendingSec);
    scrubPendingSec = null;
  } else if (scrubPendingSec != null) {
    // Let in-flight seek finish then apply latest via flush chain.
    flushScrubPictureSeek();
  }
}

export function isMediaPlaying(): boolean {
  return bound != null && !bound.paused;
}

/** Clear the transport audio banner (call when media is actually audible). */
export function clearMediaAudioHint() {
  if (sessionStore.getState().mediaAudioHint != null) {
    sessionStore.setState({ mediaAudioHint: null });
  }
}

/**
 * Call from a user gesture (Play / Record). Unmuted play — mute-first unlock
 * left the element "playing" with no audible output under Chrome autoplay.
 * Duck pads with setMediaOutputGain(0); never set muted=true during a take.
 *
 * Scrub→play: stop grains, pause, seek+wait seeked, then play (avoids cold decode).
 */
export async function startAudiblePlayback(): Promise<boolean> {
  const el = bound;
  if (!el) return false;
  cancelScrubPictureSeek();
  endScrubGesture();
  stopScrubGrain();
  attachMediaElement(el);
  await resumeStudioAudio();
  setMediaOutputGain(1);
  try {
    el.muted = false;
  } catch {
    /* ignore */
  }

  if (playInFlight) return playInFlight;

  playInFlight = (async () => {
    const target = bound;
    if (!target) return false;
    try {
      target.muted = false;
    } catch {
      /* ignore */
    }

    const us = sessionStore.getState().scrubUs;
    const sec = Math.max(0, us / 1_000_000);

    try {
      if (!target.paused) {
        try {
          target.pause();
        } catch {
          /* */
        }
      }
      await waitSeeked(target, sec);
      await resumeStudioAudio();
      await target.play();
      clearMediaAudioHint();
      return !target.paused;
    } catch {
      sessionStore.setState({
        mediaAudioHint:
          "Audio blocked — tap Play / Record again (browser autoplay).",
      });
      return false;
    } finally {
      playInFlight = null;
    }
  })();

  return playInFlight;
}

export function pausePlayback() {
  cancelScrubPictureSeek();
  stopScrubGrain();
  endScrubGesture();
  const el = bound;
  try {
    el?.pause();
  } catch {
    /* */
  }
  try {
    companion?.pause();
  } catch {
    /* */
  }
  // Prefire scrub path so first drag after play isn't a cold BufferSource.
  const us = sessionStore.getState().scrubUs;
  prefireScrubBuffer(us);
}

/** Slow/fast video+audio for take-record (1 = project tempo). */
export function setPlaybackRate(rate: number) {
  const el = bound;
  if (!el) return;
  const r = Math.max(0.25, Math.min(2, rate));
  try {
    el.playbackRate = r;
  } catch {
    /* ignore */
  }
}

export function getPlaybackRate(): number {
  return bound?.playbackRate ?? 1;
}

export function stopMediaClock() {
  if (clockRaf) cancelAnimationFrame(clockRaf);
  clockRaf = 0;
}

function seekMediaToUs(us: number) {
  const sec = Math.max(0, us / 1_000_000);
  if (bound) setMediaTime(bound, sec);
  if (companion && companion.readyState >= 1) setMediaTime(companion, sec);
}

function tickMediaClock(maxUs: number) {
  const el = bound;
  if (!el || !sessionStore.getState().transportPlaying) {
    stopMediaClock();
    return;
  }

  const loop = playbackLoopWindow(maxUs, sessionStore.getState());
  let us = Math.floor(el.currentTime * 1_000_000);

  if (loop) {
    const { startUs, endUs } = loop;
    if (us >= endUs) {
      seekMediaToUs(startUs);
      us = startUs;
      sessionStore.setState({ scrubUs: startUs });
    } else {
      sessionStore.setState({ scrubUs: us });
    }
  } else if (us >= maxUs) {
    try {
      el.pause();
    } catch {
      /* ignore */
    }
    sessionStore.setState({ scrubUs: maxUs, transportPlaying: false });
    stopMediaClock();
    return;
  } else {
    sessionStore.setState({ scrubUs: us });
  }

  clockRaf = requestAnimationFrame(() => tickMediaClock(maxUs));
}

/** Drive scrubUs from media currentTime while transport plays. */
export function startMediaClock(maxUs: number, _loopEnabledLegacy?: boolean) {
  stopMediaClock();
  clockRaf = requestAnimationFrame(() => tickMediaClock(maxUs));
}

/** Smooth picture sync while playing — correct only large drift. Idle scrub uses seekToUs coalescer. */
export function syncVideoPictureIfDrifted(scrubUs: number, playing: boolean) {
  if (!playing) return; // scrub picture owned by scheduleScrubPictureSeek
  const el = bound;
  if (!el) return;
  const target = Math.max(0, scrubUs / 1_000_000);
  if (!Number.isFinite(target)) return;
  if (Math.abs(el.currentTime - target) > 0.14) {
    setMediaTime(el, target);
    if (companion && companion.readyState >= 1) setMediaTime(companion, target);
  }
}
