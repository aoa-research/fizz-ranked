/**
 * Soft UI / keyboard / ASMR-style clicks (short taps — not mechanical hits).
 * Peak-aligned: sample start is offset so amplitude maxima land at the target time.
 * Plays into the shared studio AudioContext (same DAC path as media).
 */
import { publicUrl } from "../assets/publicUrl";
import {
  ensureStudioAudio,
  resumeStudioAudio,
} from "../media/studioAudioGraph";

function pair(normal: string, accent?: string): { normal: string; accent?: string } {
  return {
    normal: publicUrl(normal),
    accent: accent ? publicUrl(accent) : undefined,
  };
}

export type MetroClickSoundId =
  | "keyboard"
  | "cursor-tap"
  | "select"
  | "soft-ui"
  | "mouse"
  | "typing"
  | "soft-tap"
  | "short-click"
  | "asmr-key"
  | "check";

export const METRO_CLICK_SOUNDS: {
  id: MetroClickSoundId;
  label: string;
}[] = [
  { id: "keyboard", label: "Keyboard" },
  { id: "cursor-tap", label: "Cursor tap" },
  { id: "select", label: "Select click" },
  { id: "soft-ui", label: "Soft UI" },
  { id: "mouse", label: "Mouse click" },
  { id: "typing", label: "Typing tick" },
  { id: "soft-tap", label: "Soft tap" },
  { id: "short-click", label: "Short click" },
  { id: "asmr-key", label: "ASMR key" },
  { id: "check", label: "Check tick" },
];

type SamplePair = { normal: string; accent?: string };

const SAMPLE_URLS: Record<MetroClickSoundId, SamplePair> = {
  keyboard: pair("metro-clicks/key-press-1.mp3", "metro-clicks/key-press-2.mp3"),
  "cursor-tap": pair("metro-clicks/cursor-tap.wav", "metro-clicks/notch-tick.wav"),
  select: pair("metro-clicks/select-expand.wav", "metro-clicks/select-difficulty.wav"),
  "soft-ui": pair("metro-clicks/ui-click-soft.wav", "metro-clicks/ui-copy-confirm.wav"),
  mouse: pair("metro-clicks/ui-mouse-click.wav", "metro-clicks/ui-tab-switch.wav"),
  typing: pair("metro-clicks/ui-typing-tick.wav", "metro-clicks/key-confirm.mp3"),
  "soft-tap": pair("metro-clicks/sz-soft-ui-tap.wav", "metro-clicks/sz-short-ui-click.wav"),
  "short-click": pair(
    "metro-clicks/sz-short-ui-click.wav",
    "metro-clicks/default-select.wav",
  ),
  "asmr-key": pair("metro-clicks/asmr-key-soft.mp3", "metro-clicks/key-press-3.mp3"),
  check: pair("metro-clicks/check-on.wav", "metro-clicks/check-off.wav"),
};

type CachedSample = {
  buffer: AudioBuffer;
  /** Seconds from buffer start → max |amplitude| (peak of click). */
  peakOffsetSec: number;
};

const bufferCache = new Map<string, CachedSample | null>();
let preloadPromise: Promise<void> | null = null;

/** Shared studio context — same headphones layer as media. */
export function ensureMetroAudioCtx(): AudioContext | null {
  return ensureStudioAudio()?.ctx ?? null;
}

/**
 * Seconds from buffer start → loudest |sample| (first channel).
 * Prefire by this amount so the click crest lands on the trigger, not the
 * sample head. Cap at 90% of length (ignore trailing garbage).
 */
function peakOffsetSec(buf: AudioBuffer): number {
  const ch = buf.getChannelData(0);
  let peak = 0;
  let peakI = 0;
  for (let i = 0; i < ch.length; i++) {
    const v = Math.abs(ch[i]!);
    if (v > peak) {
      peak = v;
      peakI = i;
    }
  }
  const sec = peakI / buf.sampleRate;
  const cap = Math.max(0, buf.duration * 0.9);
  return Math.min(cap, Math.max(0, sec));
}

async function decodeUrl(
  ctx: AudioContext,
  url: string,
): Promise<CachedSample | null> {
  if (bufferCache.has(url)) return bufferCache.get(url) ?? null;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      bufferCache.set(url, null);
      return null;
    }
    const raw = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(raw.slice(0));
    const cached: CachedSample = {
      buffer: buf,
      peakOffsetSec: peakOffsetSec(buf),
    };
    bufferCache.set(url, cached);
    return cached;
  } catch {
    bufferCache.set(url, null);
    return null;
  }
}

/** Warm sample cache (safe to call repeatedly). Returns when all URLs decoded. */
export function preloadMetroClickSamples(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (preloadPromise) return preloadPromise;
  const ctx = ensureMetroAudioCtx();
  if (!ctx) return Promise.resolve();
  void resumeStudioAudio();
  const urls = new Set<string>();
  for (const pair of Object.values(SAMPLE_URLS)) {
    urls.add(pair.normal);
    if (pair.accent) urls.add(pair.accent);
  }
  preloadPromise = Promise.all(
    [...urls].map((url) => decodeUrl(ctx, url)),
  ).then(() => undefined);
  return preloadPromise;
}

function envGain(
  ctx: AudioContext,
  t0: number,
  peak: number,
  attack: number,
  decay: number,
): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  return g;
}

/**
 * Play buffer so its amplitude peak lands at `when` (AudioContext time).
 * Default `when` = now + tiny quantum so start isn't in the past.
 */
export type ClickAudioRoute = "click" | "play";

function outputBus(ctx: AudioContext, route: ClickAudioRoute): AudioNode {
  const studio = ensureStudioAudio();
  if (route === "play" && studio?.playGain) return studio.playGain;
  return studio?.clickGain ?? ctx.destination;
}

/** Pending scheduled clicks — cancelled on seek/stop so lookahead can't ghost. */
const pendingClicks = new Set<AudioBufferSourceNode>();

export function cancelPendingMetroClicks(): void {
  for (const src of pendingClicks) {
    try {
      src.stop();
    } catch {
      /* already stopped */
    }
    try {
      src.disconnect();
    } catch {
      /* */
    }
  }
  pendingClicks.clear();
}

function trackPending(src: AudioBufferSourceNode): void {
  pendingClicks.add(src);
  src.onended = () => {
    pendingClicks.delete(src);
  };
}

function playBuffer(
  ctx: AudioContext,
  sample: CachedSample,
  peak: number,
  when: number | undefined,
  route: ClickAudioRoute,
): void {
  const peakAt = when ?? ctx.currentTime + 0.002;
  const lead = sample.peakOffsetSec;
  const idealStart = peakAt - lead;
  const src = ctx.createBufferSource();
  src.buffer = sample.buffer;
  const g = ctx.createGain();
  g.gain.value = peak;
  src.connect(g);
  g.connect(outputBus(ctx, route));
  trackPending(src);
  const dur = sample.buffer.duration;
  if (idealStart >= ctx.currentTime - 0.0005) {
    // Prefire early so amplitude peak lands exactly on `when`.
    src.start(Math.max(ctx.currentTime, idealStart));
    return;
  }
  // Late: skip into the buffer so the remaining samples still crest at `when`.
  const skip = Math.min(
    Math.max(0, ctx.currentTime - idealStart),
    Math.max(0, dur - 0.001),
  );
  src.start(ctx.currentTime, skip);
}

function playSoftSynth(
  ctx: AudioContext,
  peak: number,
  when: number | undefined,
  route: ClickAudioRoute,
): void {
  // Synth peak ≈ attack end (1ms) — align that to `when`.
  const peakAt = when ?? ctx.currentTime + 0.002;
  const t0 = Math.max(ctx.currentTime, peakAt - 0.001);
  const n = Math.max(1, Math.floor(ctx.sampleRate * 0.035));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400;
  bp.Q.value = 1.2;
  const g = envGain(ctx, t0, peak * 0.85, 0.001, 0.03);
  src.connect(bp);
  bp.connect(g);
  g.connect(outputBus(ctx, route));
  trackPending(src);
  src.start(t0);
  src.stop(t0 + 0.04);
}

function resolveId(id: string): MetroClickSoundId {
  if (id in SAMPLE_URLS) return id as MetroClickSoundId;
  return "soft-ui";
}

/**
 * Play one click. Peak-aligned to `when` (AudioContext seconds) when provided.
 * Every beat uses the same sample + gain (no downbeat accent).
 */
export function playClickSound(
  id: MetroClickSoundId | string,
  opts: {
    accent?: boolean;
    gain?: number;
    when?: number;
    /** Play-modal hits use `play` (same bus as run video). */
    route?: ClickAudioRoute;
  } = {},
): void {
  const ctx = ensureMetroAudioCtx();
  if (!ctx) return;
  void resumeStudioAudio();
  void opts.accent; // ignored — uniform clicks
  const route = opts.route ?? "click";
  const master = Math.max(0.05, Math.min(1, opts.gain ?? 0.35));
  const peak = master * 0.85;
  const resolved = resolveId(id);
  const pair = SAMPLE_URLS[resolved];
  const url = pair.normal;
  const cached = bufferCache.get(url);
  if (cached) {
    playBuffer(ctx, cached, peak, opts.when, route);
    return;
  }
  playSoftSynth(ctx, peak, opts.when, route);
  void decodeUrl(ctx, url);
}

/** Preview always sounds (ignores soundEnabled). Call from UI gestures. */
export async function previewClickSound(
  id: MetroClickSoundId | string,
  opts: {
    accent?: boolean;
    gain?: number;
    route?: ClickAudioRoute;
  } = {},
): Promise<void> {
  const ctx = ensureMetroAudioCtx();
  if (!ctx) return;
  await resumeStudioAudio();
  await preloadMetroClickSamples();
  void opts.accent; // ignored — uniform clicks
  const resolved = resolveId(id);
  const pair = SAMPLE_URLS[resolved];
  const url = pair.normal;
  const sample = await decodeUrl(ctx, url);
  const master = Math.max(0.05, Math.min(1, opts.gain ?? 0.35));
  const peak = master * 0.85;
  if (sample) {
    playBuffer(ctx, sample, peak, undefined, opts.route ?? "click");
    return;
  }
  playSoftSynth(ctx, peak, undefined, opts.route ?? "click");
}

/** Peak lead-in for the active sample (seconds), or 0 if not decoded yet. */
export function clickPeakOffsetSec(id: MetroClickSoundId | string): number {
  const pair = SAMPLE_URLS[resolveId(id)];
  return bufferCache.get(pair.normal)?.peakOffsetSec ?? 0;
}
