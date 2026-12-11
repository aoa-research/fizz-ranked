/**
 * Premiere-class audible scrub (v2).
 *
 * - Decode once → mono scrub proxy (+ reverse)
 * - Tiled hot windows around the playhead for long media
 * - Velocity shuttle (continuous rate-linked playback) + jog grains
 * - Crossfaded overlaps, scrub EQ, duck transport element while scrubbing
 *
 * Shares studioAudioGraph destination with media + metro clicks.
 */
import { sessionStore } from "../session/sessionStore";
import { ensureStudioAudio, resumeStudioAudio } from "./studioAudioGraph";


const PROXY_RATE = 24_000;
const TILE_SEC = 6;
const TILE_RADIUS = 2;
/** Wall-time gap between jog grains. */
const JOG_GAP_MS = 18;
const JOG_MIN_S = 0.055;
const JOG_MAX_S = 0.14;
const FADE_S = 0.012;
const XFADE_S = 0.018;
/** |playback rate| above this → shuttle (continuous). */
const SHUTTLE_RATE_ENTER = 0.22;
const SHUTTLE_RATE_EXIT = 0.12;
/** Never above 1× (no high pitch). Slower scrub → lower rate. */
const RATE_MIN = 0.4;
const RATE_MAX = 1;
const IDLE_STOP_MS = 90;
const VEL_EMA = 0.28;
/** Cap EMA so whip scrub doesn't explode rate / thrash shuttle. */
const VEL_US_PER_SEC_CAP = 4_000_000; // 4× realtime
const SHUTTLE_REANCHOR_S = 0.22;
const SHUTTLE_RESTART_GAP_MS = 45;
/** Full reverse proxy only under this duration (else per-tile reverse). */
const FULL_REVERSE_MAX_S = 8 * 60;

type Tile = {
  index: number;
  startSec: number;
  fwd: AudioBuffer;
  rev: AudioBuffer;
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let scrubEq: BiquadFilterNode | null = null;
/** Silent constant source — keeps AudioContext render quantum warm. */
let keepAlive: ConstantSourceNode | null = null;
let keepAliveGain: GainNode | null = null;
let prefireDoneForUrl: string | null = null;

/** Source decode (may be stereo / native rate). */
let sourceBuf: AudioBuffer | null = null;
/** Mono scrub proxy @ PROXY_RATE. */
let mono: AudioBuffer | null = null;
/** Full reverse of mono when short enough. */
let monoRev: AudioBuffer | null = null;
let bufferUrl: string | null = null;
let decodeGen = 0;
let decodePromise: Promise<void> | null = null;

const tiles = new Map<number, Tile>();
let tileBuildGen = 0;

let lastUs = 0;
let lastWallMs = 0;
let velUsPerSec = 0; // signed
let scrubbing = false;
let idleTimer = 0;

/** Dual jog voices for crossfade. */
let jogA: { src: AudioBufferSourceNode; g: GainNode } | null = null;
let jogB: { src: AudioBufferSourceNode; g: GainNode } | null = null;
let jogFlip = false;
let lastJogMs = 0;
let lastShuttleRestartMs = 0;

/** Continuous shuttle voice. */
let shuttle: {
  src: AudioBufferSourceNode;
  g: GainNode;
  dir: 1 | -1;
  startedAtCtx: number;
  startedAtMedia: number;
  rate: number;
} | null = null;

/** Map |media/wall| → playbackRate: slow→lower, never above 1×. */
function scrubPlaybackRate(rateAbs: number): number {
  if (!(rateAbs > 0) || !Number.isFinite(rateAbs)) return RATE_MIN;
  return Math.min(RATE_MAX, Math.max(RATE_MIN, rateAbs));
}

function ensureGraph(): AudioContext | null {
  const studio = ensureStudioAudio();
  if (!studio) return null;
  if (!ctx) {
    ctx = studio.ctx;
    scrubEq = ctx.createBiquadFilter();
    scrubEq.type = "highshelf";
    scrubEq.frequency.value = 1800;
    scrubEq.gain.value = 2.5;
    master = ctx.createGain();
    master.gain.value = 0.9;
    scrubEq.connect(master);
    master.connect(studio.scrubGain);
  }
  return ctx;
}

async function resumeCtx(_c: AudioContext): Promise<void> {
  await resumeStudioAudio();
}

function ensureKeepAlive(c: AudioContext): void {
  if (keepAlive || !master) return;
  try {
    keepAlive = c.createConstantSource();
    keepAliveGain = c.createGain();
    keepAliveGain.gain.value = 0;
    keepAlive.connect(keepAliveGain);
    keepAliveGain.connect(master);
    keepAlive.start();
  } catch {
    keepAlive = null;
    keepAliveGain = null;
  }
}

/**
 * Prefire a near-silent grain so the first real scrub/play handoff isn't cold.
 * Safe to call often; no-ops until mono proxy exists.
 */
export function prefireScrubBuffer(atUs?: number): void {
  const c = ensureGraph();
  if (!c || !scrubEq || !mono) return;
  void resumeCtx(c);
  ensureKeepAlive(c);

  const dur = mono.duration;
  if (!(dur > 0)) return;
  const sec =
    atUs != null
      ? Math.max(0, Math.min(dur - 0.002, atUs / 1_000_000))
      : 0;
  const src = c.createBufferSource();
  src.buffer = mono;
  const g = c.createGain();
  // Audible path warm, not user-hearable.
  g.gain.value = 0.00008;
  src.connect(g);
  g.connect(scrubEq);
  try {
    src.start(0, sec, 0.03);
  } catch {
    /* */
  }
  prefireDoneForUrl = bufferUrl;
}

/** True once proxy is ready for scrub. */
export function scrubBufferReady(): boolean {
  return mono != null && mono.duration > 0;
}

function clearIdle() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = 0;
  }
}

function armIdleStop() {
  clearIdle();
  idleTimer = window.setTimeout(() => {
    idleTimer = 0;
    endScrubGesture();
  }, IDLE_STOP_MS);
}

function stopNode(src: AudioBufferSourceNode | null | undefined) {
  if (!src) return;
  try {
    src.stop(0);
  } catch {
    /* already */
  }
  try {
    src.disconnect();
  } catch {
    /* */
  }
}

function stopJog() {
  stopNode(jogA?.src);
  stopNode(jogB?.src);
  try {
    jogA?.g.disconnect();
  } catch {
    /* */
  }
  try {
    jogB?.g.disconnect();
  } catch {
    /* */
  }
  jogA = null;
  jogB = null;
}

function stopShuttle() {
  if (!shuttle) return;
  const c = ctx;
  const sh = shuttle;
  shuttle = null;
  if (c) {
    try {
      const t = c.currentTime;
      sh.g.gain.cancelScheduledValues(t);
      sh.g.gain.setValueAtTime(sh.g.gain.value, t);
      sh.g.gain.linearRampToValueAtTime(0, t + FADE_S);
      stopNode(sh.src);
    } catch {
      stopNode(sh.src);
    }
  } else {
    stopNode(sh.src);
  }
}

export function stopScrubGrain(): void {
  stopJog();
  stopShuttle();
}

/** Mix to mono Float32. */
function downmixMono(buf: AudioBuffer): Float32Array {
  const n = buf.length;
  const out = new Float32Array(n);
  const ch0 = buf.getChannelData(0);
  if (buf.numberOfChannels === 1) {
    out.set(ch0);
    return out;
  }
  const ch1 = buf.getChannelData(1);
  for (let i = 0; i < n; i++) out[i] = (ch0[i] + ch1[i]) * 0.5;
  return out;
}

/** Linear resample mono → PROXY_RATE. */
function resampleMono(
  samples: Float32Array,
  fromRate: number,
  toRate: number,
): Float32Array {
  if (fromRate === toRate) return samples;
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const src = i * ratio;
    const i0 = Math.floor(src);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const f = src - i0;
    out[i] = samples[i0]! * (1 - f) + samples[i1]! * f;
  }
  return out;
}

function reverseCopy(samples: Float32Array): Float32Array {
  const out = new Float32Array(samples.length);
  for (let i = 0, j = samples.length - 1; i < samples.length; i++, j--) {
    out[i] = samples[j]!;
  }
  return out;
}

function bufferFromMono(
  c: AudioContext,
  samples: Float32Array,
  rate: number,
): AudioBuffer {
  const b = c.createBuffer(1, samples.length, rate);
  b.getChannelData(0).set(samples);
  return b;
}

async function buildProxies(
  c: AudioContext,
  src: AudioBuffer,
  gen: number,
): Promise<void> {
  const mixed = downmixMono(src);
  const resampled = resampleMono(mixed, src.sampleRate, PROXY_RATE);
  if (gen !== decodeGen) return;
  mono = bufferFromMono(c, resampled, PROXY_RATE);
  if (mono.duration <= FULL_REVERSE_MAX_S) {
    monoRev = bufferFromMono(c, reverseCopy(resampled), PROXY_RATE);
  } else {
    monoRev = null;
  }
  tiles.clear();
  tileBuildGen += 1;
}

function tileIndexForSec(sec: number): number {
  return Math.max(0, Math.floor(sec / TILE_SEC));
}

function ensureTile(index: number): Tile | null {
  const c = ensureGraph();
  if (!c || !mono) return null;
  const existing = tiles.get(index);
  if (existing) return existing;
  const startSec = index * TILE_SEC;
  if (startSec >= mono.duration) return null;
  const rate = mono.sampleRate;
  const startSample = Math.floor(startSec * rate);
  const endSample = Math.min(
    mono.length,
    Math.floor((startSec + TILE_SEC) * rate),
  );
  const len = Math.max(1, endSample - startSample);
  const fwdData = new Float32Array(len);
  mono.copyFromChannel(fwdData, 0, startSample);
  const fwd = bufferFromMono(c, fwdData, rate);
  const rev = bufferFromMono(c, reverseCopy(fwdData), rate);
  const tile: Tile = { index, startSec, fwd, rev };
  tiles.set(index, tile);
  return tile;
}

function prefetchTiles(centerSec: number) {
  if (!mono) return;
  const center = tileIndexForSec(centerSec);
  const maxIdx = tileIndexForSec(Math.max(0, mono.duration - 0.001));
  const keep = new Set<number>();
  for (let i = center - TILE_RADIUS; i <= center + TILE_RADIUS; i++) {
    if (i < 0 || i > maxIdx) continue;
    keep.add(i);
    ensureTile(i);
  }
  for (const k of [...tiles.keys()]) {
    if (!keep.has(k)) tiles.delete(k);
  }
}

function pickPlaybackBuffer(
  mediaSec: number,
  reverse: boolean,
): { buf: AudioBuffer; offsetInBuf: number } | null {
  if (!mono) return null;
  const dur = mono.duration;
  const sec = Math.max(0, Math.min(dur - 0.0005, mediaSec));

  if (!reverse && mono) {
    // Prefer full mono for shuttle continuity when we have it short,
    // else tile.
    if (monoRev || dur <= FULL_REVERSE_MAX_S) {
      return { buf: mono, offsetInBuf: sec };
    }
  }
  if (reverse && monoRev) {
    return { buf: monoRev, offsetInBuf: Math.max(0, dur - sec) };
  }

  const idx = tileIndexForSec(sec);
  const tile = ensureTile(idx);
  if (!tile) return null;
  prefetchTiles(sec);
  if (reverse) {
    const local = sec - tile.startSec;
    const localRev = Math.max(0, tile.fwd.duration - local);
    return { buf: tile.rev, offsetInBuf: localRev };
  }
  return { buf: tile.fwd, offsetInBuf: Math.max(0, sec - tile.startSec) };
}

async function decodeObjectUrl(url: string): Promise<AudioBuffer | null> {
  const c = ensureGraph();
  if (!c) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const raw = await res.arrayBuffer();
    return await c.decodeAudioData(raw.slice(0));
  } catch {
    return null;
  }
}

/** Warm / swap scrub PCM when author media changes. */
export function warmScrubAudio(objectUrl: string | null): void {
  if (!objectUrl) {
    decodeGen += 1;
    sourceBuf = null;
    mono = null;
    monoRev = null;
    bufferUrl = null;
    decodePromise = null;
    prefireDoneForUrl = null;
    tiles.clear();
    endScrubGesture();
    return;
  }
  if (objectUrl === bufferUrl && (mono || decodePromise)) {
    if (mono && prefireDoneForUrl !== objectUrl) prefireScrubBuffer(0);
    return;
  }
  const gen = ++decodeGen;
  sourceBuf = null;
  mono = null;
  monoRev = null;
  prefireDoneForUrl = null;
  tiles.clear();
  bufferUrl = objectUrl;
  const c = ensureGraph();
  decodePromise = (async () => {
    const buf = await decodeObjectUrl(objectUrl);
    if (gen !== decodeGen || !buf || !c) return;
    sourceBuf = buf;
    await buildProxies(c, buf, gen);
    if (gen !== decodeGen || !mono) return;
    prefetchTiles(0);
    ensureKeepAlive(c);
    await resumeCtx(c);
    prefireScrubBuffer(0);
  })();
}

function updateVelocity(us: number, wallMs: number) {
  const dtMs = wallMs - lastWallMs;
  if (dtMs > 0 && dtMs < 400 && lastWallMs > 0) {
    let inst = ((us - lastUs) / dtMs) * 1000; // us/sec
    inst = Math.max(
      -VEL_US_PER_SEC_CAP,
      Math.min(VEL_US_PER_SEC_CAP, inst),
    );
    velUsPerSec = velUsPerSec * (1 - VEL_EMA) + inst * VEL_EMA;
  }
  lastUs = us;
  lastWallMs = wallMs;
}

function shuttleMediaPosSec(): number | null {
  if (!shuttle || !ctx || !mono) return null;
  const elapsed = (ctx.currentTime - shuttle.startedAtCtx) * shuttle.rate;
  if (shuttle.dir === 1) {
    return Math.min(mono.duration, shuttle.startedAtMedia + elapsed);
  }
  return Math.max(0, shuttle.startedAtMedia - elapsed);
}

function startShuttle(mediaSec: number, rateSigned: number) {
  const c = ensureGraph();
  if (!c || !scrubEq || !mono) return;
  const now = performance.now();
  if (now - lastShuttleRestartMs < SHUTTLE_RESTART_GAP_MS) return;
  lastShuttleRestartMs = now;

  const dir: 1 | -1 = rateSigned >= 0 ? 1 : -1;
  const rate = scrubPlaybackRate(Math.abs(rateSigned));
  const pick = pickPlaybackBuffer(mediaSec, dir < 0);
  if (!pick) return;

  stopShuttle();
  stopJog();

  const src = c.createBufferSource();
  src.buffer = pick.buf;
  src.playbackRate.value = rate;
  const g = c.createGain();
  const t0 = c.currentTime;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(1, t0 + FADE_S);
  src.connect(g);
  g.connect(scrubEq);
  const remain = Math.max(0.05, pick.buf.duration - pick.offsetInBuf);
  try {
    src.start(0, pick.offsetInBuf, remain / rate + 0.05);
  } catch {
    return;
  }
  shuttle = {
    src,
    g,
    dir,
    startedAtCtx: t0,
    startedAtMedia: mediaSec,
    rate,
  };
  src.onended = () => {
    if (shuttle?.src === src) shuttle = null;
  };
}

function maintainShuttle(mediaSec: number, rateSigned: number) {
  const c = ctx;
  if (!c || !mono) return;
  const dir: 1 | -1 = rateSigned >= 0 ? 1 : -1;
  const rate = scrubPlaybackRate(Math.abs(rateSigned));

  if (!shuttle || shuttle.dir !== dir) {
    startShuttle(mediaSec, rateSigned);
    return;
  }

  // Smooth rate (still ≤ 1×)
  try {
    shuttle.src.playbackRate.setTargetAtTime(rate, c.currentTime, 0.04);
    shuttle.rate = rate;
  } catch {
    /* */
  }

  const approx = shuttleMediaPosSec();
  if (approx == null) {
    startShuttle(mediaSec, rateSigned);
    return;
  }
  // Soft re-anchor only — thrashing on fast whip was the break.
  if (Math.abs(approx - mediaSec) > SHUTTLE_REANCHOR_S) {
    startShuttle(mediaSec, rateSigned);
  }
}

function fireJog(mediaSec: number, rateAbs: number) {
  const c = ensureGraph();
  if (!c || !scrubEq || !mono) return;
  const now = performance.now();
  if (now - lastJogMs < JOG_GAP_MS) return;
  lastJogMs = now;

  const reverse = velUsPerSec < 0;
  const pick = pickPlaybackBuffer(mediaSec, reverse);
  if (!pick) return;

  const grain =
    JOG_MIN_S + (JOG_MAX_S - JOG_MIN_S) * Math.min(1, rateAbs / 1.2);
  const playDur = Math.min(
    grain,
    Math.max(0.03, pick.buf.duration - pick.offsetInBuf),
  );

  const src = c.createBufferSource();
  src.buffer = pick.buf;
  // Normal pitch at speed; only drop pitch when scrubbing slowly.
  src.playbackRate.value = scrubPlaybackRate(rateAbs);
  const g = c.createGain();
  const t0 = c.currentTime;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(1, t0 + FADE_S);
  g.gain.setValueAtTime(1, t0 + Math.max(FADE_S, playDur - FADE_S));
  g.gain.linearRampToValueAtTime(0, t0 + playDur);

  // Crossfade previous jog voice down.
  const prev = jogFlip ? jogA : jogB;
  if (prev) {
    try {
      prev.g.gain.cancelScheduledValues(t0);
      prev.g.gain.setValueAtTime(prev.g.gain.value, t0);
      prev.g.gain.linearRampToValueAtTime(0, t0 + XFADE_S);
    } catch {
      /* */
    }
  }

  src.connect(g);
  g.connect(scrubEq);
  try {
    src.start(0, pick.offsetInBuf, playDur);
  } catch {
    return;
  }

  const slot = { src, g };
  if (jogFlip) {
    stopNode(jogA?.src);
    jogA = slot;
  } else {
    stopNode(jogB?.src);
    jogB = slot;
  }
  jogFlip = !jogFlip;
  src.onended = () => {
    if (jogA?.src === src) jogA = null;
    if (jogB?.src === src) jogB = null;
  };
}

/**
 * Premiere-style scrub tick at source microseconds.
 * No-op while transport plays.
 */
export function playScrubGrain(us: number): void {
  if (sessionStore.getState().transportPlaying) {
    endScrubGesture();
    return;
  }
  const c = ensureGraph();
  if (!c) return;
  void resumeCtx(c);
  ensureKeepAlive(c);

  if (!mono) {
    if (bufferUrl && !decodePromise) warmScrubAudio(bufferUrl);
    return;
  }
  if (prefireDoneForUrl !== bufferUrl) prefireScrubBuffer(us);

  const wall = performance.now();
  updateVelocity(us, wall);
  scrubbing = true;
  armIdleStop();

  const mediaSec = Math.max(
    0,
    Math.min(mono.duration - 0.0005, us / 1_000_000),
  );
  prefetchTiles(mediaSec);

  const rateSigned = velUsPerSec / 1_000_000; // realtime units
  const rateAbs = Math.abs(rateSigned);

  // Faster than 1×: stay at normal pitch with grains (shuttle can't outrun playhead).
  if (rateAbs > 1.05) {
    if (shuttle) stopShuttle();
    fireJog(mediaSec, 1);
    return;
  }

  if (
    rateAbs >= SHUTTLE_RATE_ENTER ||
    (shuttle && rateAbs >= SHUTTLE_RATE_EXIT)
  ) {
    maintainShuttle(
      mediaSec,
      rateSigned || (velUsPerSec >= 0 ? RATE_MIN : -RATE_MIN),
    );
    return;
  }

  // Slow / precise → lower-pitch jog grains.
  if (shuttle) stopShuttle();
  fireJog(mediaSec, Math.max(RATE_MIN, rateAbs));
}

/** Pointer / gesture ended — park scrub audio cleanly. */
export function endScrubGesture(): void {
  clearIdle();
  scrubbing = false;
  velUsPerSec = 0;
  lastWallMs = 0;
  stopScrubGrain();
}

/** @deprecated alias — use playScrubGrain */
export function scrubAudibleAtUs(us: number): void {
  playScrubGrain(us);
}

/** Test/debug */
export function scrubAudioDebug() {
  return {
    hasMono: !!mono,
    hasRev: !!monoRev,
    tiles: tiles.size,
    duration: mono?.duration ?? 0,
    scrubbing,
    vel: velUsPerSec,
    sourceBuf: !!sourceBuf,
    tileBuildGen,
  };
}
