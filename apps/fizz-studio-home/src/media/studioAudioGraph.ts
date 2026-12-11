/**
 * Shared headphones layer — one AudioContext for media, metro clicks, and scrub.
 *
 * Video audio is routed via createMediaElementSource so clicks scheduled on
 * ctx.currentTime share the same DAC path as the heard waveform (no dual-clock
 * ~10ms skew between HTMLMediaElement and a separate click context).
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let mediaGain: GainNode | null = null;
let clickGain: GainNode | null = null;
let scrubGain: GainNode | null = null;
let playGain: GainNode | null = null;
let mediaSource: MediaElementAudioSourceNode | null = null;
let attachedEl: HTMLMediaElement | null = null;
/** One MediaElementSource per element for the page lifetime (API forbids a second). */
const sourceByEl = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

export type StudioAudioGraph = {
  ctx: AudioContext;
  master: GainNode;
  mediaGain: GainNode;
  clickGain: GainNode;
  scrubGain: GainNode;
  playGain: GainNode;
};

export function ensureStudioAudio(): StudioAudioGraph | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!ctx) {
    ctx = new Ctx({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);

    mediaGain = ctx.createGain();
    mediaGain.gain.value = 1;
    mediaGain.connect(master);

    clickGain = ctx.createGain();
    clickGain.gain.value = 1;
    clickGain.connect(master);

    scrubGain = ctx.createGain();
    scrubGain.gain.value = 1;
    scrubGain.connect(master);

    playGain = ctx.createGain();
    playGain.gain.value = 1;
    playGain.connect(master);
  }

  if (!playGain && ctx && master) {
    playGain = ctx.createGain();
    playGain.gain.value = 1;
    playGain.connect(master);
  }

  return {
    ctx,
    master: master!,
    mediaGain: mediaGain!,
    clickGain: clickGain!,
    scrubGain: scrubGain!,
    playGain: playGain!,
  };
}

export function setStudioPlayGain(gain: number): void {
  const g = ensureStudioAudio();
  if (!g) return;
  const v = Math.max(0, Math.min(1, gain));
  try {
    g.playGain.gain.setTargetAtTime(v, g.ctx.currentTime, 0.008);
  } catch {
    g.playGain.gain.value = v;
  }
}

export function setStudioClickGain(gain: number): void {
  const g = ensureStudioAudio();
  if (!g) return;
  const v = Math.max(0, Math.min(1, gain));
  try {
    g.clickGain.gain.setTargetAtTime(v, g.ctx.currentTime, 0.008);
  } catch {
    g.clickGain.gain.value = v;
  }
}

export async function resumeStudioAudio(): Promise<void> {
  const g = ensureStudioAudio();
  if (!g) return;
  if (g.ctx.state === "suspended") {
    try {
      await g.ctx.resume();
    } catch {
      /* autoplay */
    }
  }
}

/**
 * Route media element audio into the shared graph (once per element).
 * After this, element output is the Web Audio path — duck with setStudioMediaGain.
 */
/** Fan-in to playGain without tearing down the mediaGain route (one source per element). */
export function connectMediaElementToPlayGain(
  el: HTMLMediaElement,
  enabled: boolean,
): void {
  const g = ensureStudioAudio();
  if (!g) return;
  if (!sourceByEl.has(el)) attachMediaElement(el);
  const src = sourceByEl.get(el);
  if (!src) return;
  if (enabled) {
    try {
      src.connect(g.playGain);
    } catch {
      /* already linked */
    }
  } else {
    try {
      src.disconnect(g.playGain);
    } catch {
      /* */
    }
  }
}

export function attachMediaElement(el: HTMLMediaElement | null): void {
  const g = ensureStudioAudio();
  if (!g) {
    attachedEl = el;
    return;
  }

  if (!el) {
    try {
      mediaSource?.disconnect();
    } catch {
      /* */
    }
    mediaSource = null;
    attachedEl = null;
    return;
  }

  if (attachedEl === el && mediaSource) return;

  try {
    mediaSource?.disconnect();
  } catch {
    /* */
  }

  try {
    let src = sourceByEl.get(el);
    if (!src) {
      src = g.ctx.createMediaElementSource(el);
      sourceByEl.set(el, src);
    }
    src.connect(g.mediaGain);
    mediaSource = src;
    attachedEl = el;
    try {
      el.volume = 1;
      el.muted = false;
    } catch {
      /* */
    }
  } catch (err) {
    // CORS / already owned elsewhere — leave native element audio.
    console.warn("[studioAudioGraph] createMediaElementSource failed", err);
    mediaSource = null;
    attachedEl = el;
  }
}

export function isMediaRoutedThroughGraph(): boolean {
  return mediaSource != null && attachedEl != null;
}

export function getAttachedMediaElement(): HTMLMediaElement | null {
  return attachedEl;
}

/** Duck / restore heard media (0…1) without pausing the element. */
export function setStudioMediaGain(gain: number): void {
  const g = ensureStudioAudio();
  if (!g) return;
  const v = Math.max(0, Math.min(1, gain));
  try {
    g.mediaGain.gain.setTargetAtTime(v, g.ctx.currentTime, 0.01);
  } catch {
    g.mediaGain.gain.value = v;
  }
}

/**
 * Map a media timeline second → AudioContext time using the live element clock.
 * Falls back to scrubMs anchor when no element is attached.
 */
export function mediaSecToCtxTime(
  targetMediaSec: number,
  fallbackScrubMs?: number,
): number | null {
  const g = ensureStudioAudio();
  if (!g) return null;
  const el = attachedEl;
  if (el && !el.paused && Number.isFinite(el.currentTime)) {
    const mediaNow = el.currentTime;
    return g.ctx.currentTime + (targetMediaSec - mediaNow);
  }
  if (fallbackScrubMs != null) {
    const deltaSec = targetMediaSec - fallbackScrubMs / 1000;
    return g.ctx.currentTime + deltaSec;
  }
  return g.ctx.currentTime + Math.max(0, targetMediaSec);
}

/** Total reported graph→DAC latency (seconds), or 0 if unavailable. */
export function studioOutputLatencySec(): number {
  const g = ensureStudioAudio();
  if (!g) return 0;
  const base = typeof g.ctx.baseLatency === "number" ? g.ctx.baseLatency : 0;
  const out =
    typeof (g.ctx as AudioContext).outputLatency === "number"
      ? (g.ctx as AudioContext).outputLatency
      : 0;
  return Math.max(0, base + out);
}
