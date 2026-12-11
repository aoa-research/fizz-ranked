// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04,UL-10
/**
 * Waveform peaks aligned to media clock.
 * Prefer real decode (AudioContext / wavesurfer). Seeded envelopes are last
 * resort only — they cannot sync to the playhead.
 */
import WaveSurfer from "wavesurfer.js";

export type WavePeaks = {
  /** Interleaved min/max per column, length = columns * 2 */
  minMax: Float32Array;
  columns: number;
  source: "decoded" | "seeded";
  /** Decoded audio length ms when known (for drift diagnostics). */
  audioDurationMs?: number;
};

/** Target ms per peak column (1–5). Note lattice stays 20ms; wave is denser. */
export const WAVE_PEAK_MS = 2;
const WAVE_PEAK_COLS_MIN = 640;
const WAVE_PEAK_COLS_MAX = 48_000;

/** Columns so each peak bar ≈ `msPerCol` of media (clamped for memory). */
export function peakColumnsForDurationMs(
  durationMs: number,
  msPerCol: number = WAVE_PEAK_MS,
): number {
  const safeMs = Math.max(1, durationMs);
  const step = Math.min(5, Math.max(1, msPerCol));
  return Math.max(
    WAVE_PEAK_COLS_MIN,
    Math.min(WAVE_PEAK_COLS_MAX, Math.ceil(safeMs / step)),
  );
}

export function peakMsPerColumn(
  durationMs: number,
  columns: number,
): number {
  return durationMs / Math.max(1, columns);
}

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Last-resort fake envelope — NOT playhead-aligned. */
export function seededWavePeaks(
  seedKey: string,
  columns = 2400,
): WavePeaks {
  const rnd = mulberry32(hash32(seedKey || "empty-source"));
  const minMax = new Float32Array(columns * 2);
  const phrases = 5 + Math.floor(rnd() * 4);
  const phrasePeaks: number[] = [];
  for (let p = 0; p < phrases; p++) phrasePeaks.push(0.25 + rnd() * 0.75);

  for (let i = 0; i < columns; i++) {
    const t = i / columns;
    const phrase = Math.min(phrases - 1, Math.floor(t * phrases));
    const local = t * phrases - phrase;
    const phraseEnv =
      phrasePeaks[phrase]! *
      Math.sin(Math.PI * Math.min(1, Math.max(0, local)));
    const beat = Math.abs(Math.sin(t * Math.PI * 32 + rnd() * 0.01));
    const sub = 0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 8));
    const noise = rnd();
    const grit = rnd() * rnd();
    const transient =
      beat > 0.92 ? 0.35 + rnd() * 0.55 : beat > 0.8 ? 0.12 + rnd() * 0.2 : 0;
    let amp =
      phraseEnv * (0.45 * sub + 0.25 * beat + 0.2 * noise + 0.1 * grit) +
      transient;
    amp = Math.min(1, Math.max(0.02, amp));
    minMax[i * 2] = -(amp * (0.75 + rnd() * 0.2));
    minMax[i * 2 + 1] = amp * (0.85 + rnd() * 0.15);
  }

  return { minMax, columns, source: "seeded" };
}

/** Uniform time bins across the buffer (playhead ↔ column). */
export function peaksFromChannel(
  data: Float32Array,
  columns: number,
): Float32Array {
  const minMax = new Float32Array(columns * 2);
  const n = data.length;
  for (let c = 0; c < columns; c++) {
    const start = Math.floor((c / columns) * n);
    const end = Math.max(start + 1, Math.floor(((c + 1) / columns) * n));
    let lo = 0;
    let hi = 0;
    for (let i = start; i < end; i++) {
      const v = data[i]!;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    minMax[c * 2] = lo;
    minMax[c * 2 + 1] = hi;
  }
  let peak = 1e-6;
  for (let i = 0; i < minMax.length; i++) {
    peak = Math.max(peak, Math.abs(minMax[i]!));
  }
  const inv = 1 / peak;
  for (let i = 0; i < minMax.length; i++) minMax[i]! *= inv;
  return minMax;
}

function peaksFromAudioBuffer(
  audio: AudioBuffer,
  columns: number,
): WavePeaks {
  const ch = audio.getChannelData(0);
  return {
    minMax: peaksFromChannel(ch, columns),
    columns,
    source: "decoded",
    audioDurationMs: audio.duration * 1000,
  };
}

async function decodeWithAudioContext(
  buf: ArrayBuffer,
  columns: number,
): Promise<WavePeaks> {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(buf.slice(0));
    return peaksFromAudioBuffer(audio, columns);
  } finally {
    void ctx.close();
  }
}

/**
 * wavesurfer decode path — works for many mp4/mov containers where a raw
 * decodeAudioData call is flaky, and keeps peaks on media time.
 */
async function decodeWithWaveSurfer(
  objectUrl: string,
  columns: number,
): Promise<WavePeaks> {
  const host = document.createElement("div");
  host.setAttribute("data-wave-decode-host", "1");
  host.style.cssText =
    "position:fixed;left:-9999px;top:0;width:320px;height:24px;opacity:0;pointer-events:none;";
  document.body.appendChild(host);

  const ws = WaveSurfer.create({
    container: host,
    height: 24,
    interact: false,
    backend: "WebAudio",
    waveColor: "#666",
    progressColor: "#666",
  });

  try {
    await ws.load(objectUrl);
    const audio = ws.getDecodedData();
    if (!audio || audio.length < 16) {
      throw new Error("wavesurfer produced empty AudioBuffer");
    }
    return peaksFromAudioBuffer(audio, columns);
  } finally {
    try {
      ws.destroy();
    } catch {
      /* ignore */
    }
    host.remove();
  }
}

export async function loadWavePeaks(
  objectUrl: string | undefined,
  seedKey: string,
  columns = 2400,
): Promise<WavePeaks> {
  if (!objectUrl) return seededWavePeaks(seedKey, columns);

  // 1) Native decode (audio files + many mp4/mov AAC tracks)
  try {
    const res = await fetch(objectUrl);
    const buf = await res.arrayBuffer();
    return await decodeWithAudioContext(buf, columns);
  } catch {
    /* fall through */
  }

  // 2) wavesurfer WebAudio load (better container demux for video)
  if (typeof document !== "undefined") {
    try {
      return await decodeWithWaveSurfer(objectUrl, columns);
    } catch {
      /* fall through */
    }
  }

  // 3) Fake envelope — UI must show this is not playhead-truth
  return seededWavePeaks(seedKey, columns);
}

export type DrawWaveOpts = {
  accent?: string;
  base?: string;
  /** Inclusive start fraction of the source [0..1]. */
  startFrac?: number;
  /** Exclusive end fraction of the source [0..1]. */
  endFrac?: number;
  /** Vertical gain for fat/zoom views (1 = normal). */
  gain?: number;
  /** Beat/subdivision guides drawn across the window (count of lines). */
  beatLines?: number;
};

export function drawWaveform(
  canvas: HTMLCanvasElement,
  peaks: WavePeaks,
  opts?: DrawWaveOpts,
) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 640;
  const cssH = canvas.clientHeight || 52;
  const w = Math.max(1, Math.floor(cssW * dpr));
  const h = Math.max(1, Math.floor(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext("2d");
  if (!g) return;

  g.clearRect(0, 0, w, h);
  g.fillStyle = opts?.base ?? "#050607";
  g.fillRect(0, 0, w, h);

  const mid = h / 2;
  const cols = peaks.columns;
  const startFrac = Math.min(1, Math.max(0, opts?.startFrac ?? 0));
  const endFrac = Math.min(1, Math.max(startFrac + 0.001, opts?.endFrac ?? 1));
  const i0 = Math.floor(startFrac * cols);
  const i1 = Math.max(i0 + 1, Math.ceil(endFrac * cols));
  const windowCols = i1 - i0;
  const gain = Math.max(0.5, opts?.gain ?? 1);
  const accent = peaks.source === "seeded" ? "#6a5050" : "#6a7a8c";
  const bright = peaks.source === "seeded" ? "#a87878" : "#9aa8b8";

  g.strokeStyle = "rgba(58, 69, 84, 0.55)";
  g.lineWidth = dpr;
  g.beginPath();
  g.moveTo(0, mid);
  g.lineTo(w, mid);
  g.stroke();

  const beats = opts?.beatLines ?? 0;
  if (beats > 1) {
    g.strokeStyle = "rgba(90, 200, 230, 0.22)";
    g.lineWidth = dpr;
    for (let b = 1; b < beats; b++) {
      const x = Math.floor((b / beats) * w) + 0.5;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
  }

  // One column = one uniform time slice → x maps linearly to playhead.
  const step = w / windowCols;
  g.lineWidth = Math.max(1, Math.min(dpr * 1.25, step * 0.95));
  g.lineCap = "butt";
  g.globalAlpha = 0.95;

  const ampH = (mid - 3) * gain;
  for (let i = 0; i < windowCols; i++) {
    const src = i0 + i;
    if (src >= cols) break;
    const lo = peaks.minMax[src * 2]!;
    const hi = peaks.minMax[src * 2 + 1]!;
    const x = Math.floor(i * step) + 0.5;
    const y0 = mid - Math.min(mid - 2, hi * ampH);
    const y1 = mid - Math.max(-(mid - 2), lo * ampH);
    if (Math.abs(y1 - y0) < dpr) continue;
    const energy = Math.max(Math.abs(lo), Math.abs(hi));
    g.strokeStyle = energy > 0.7 ? bright : accent;
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x, y1);
    g.stroke();
  }
  g.globalAlpha = 1;
}
