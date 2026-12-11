/**
 * Play lifecycle SFX on the play audio bus (count-in, go, fail, win).
 */
import {
  ensureStudioAudio,
  resumeStudioAudio,
} from "../../media/studioAudioGraph";
import { publicUrl } from "../../assets/publicUrl";

/** mixkit-simple-game-countdown-921 — go tone / first note at 3.0s */
export const COUNTDOWN_SEQUENCE_URL = publicUrl("play/countdown-sequence.wav");
/** Gameplay + video scrub start (ms from countdown audio t=0). */
export const PLAY_COUNTDOWN_GO_MS = 3000;
/** UI digit flips at 0 / 1s / 2s; blank overlay at go. */
export const PLAY_COUNTDOWN_UI_STEP_MS = 1000;

const URLS = {
  countdownSequence: COUNTDOWN_SEQUENCE_URL,
  go: publicUrl("play/go-horn.wav"),
  failWrong: publicUrl("play/run-fail-wrong.wav"),
  failSuspense: publicUrl("play/run-fail-suspense.wav"),
  /** mixkit-medieval-show-fanfare-announcement-226 */
  win: publicUrl("play/run-win.wav"),
  miss: publicUrl("play/note-miss.wav"),
} as const;

const bufferCache = new Map<string, AudioBuffer | null>();
let preloadPromise: Promise<void> | null = null;
let countdownSource: AudioBufferSourceNode | null = null;
let suspenseSource: AudioBufferSourceNode | null = null;
let suspenseGain: GainNode | null = null;

async function decodeUrl(url: string): Promise<AudioBuffer | null> {
  if (bufferCache.has(url)) return bufferCache.get(url) ?? null;
  const studio = ensureStudioAudio();
  if (!studio) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      bufferCache.set(url, null);
      return null;
    }
    const raw = await res.arrayBuffer();
    const buf = await studio.ctx.decodeAudioData(raw.slice(0));
    bufferCache.set(url, buf);
    return buf;
  } catch {
    bufferCache.set(url, null);
    return null;
  }
}

export function preloadPlayRunSounds(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (preloadPromise) return preloadPromise;
  preloadPromise = Promise.all(
    Object.values(URLS).map((u) => decodeUrl(u)),
  ).then(() => undefined);
  return preloadPromise;
}

export function stopCountdownSequence(): void {
  if (!countdownSource) return;
  try {
    countdownSource.stop();
    countdownSource.disconnect();
  } catch {
    /* */
  }
  countdownSource = null;
}

export function stopFailSuspense(): void {
  if (suspenseSource) {
    try {
      suspenseSource.stop();
      suspenseSource.disconnect();
    } catch {
      /* */
    }
    suspenseSource = null;
  }
  if (suspenseGain) {
    try {
      suspenseGain.disconnect();
    } catch {
      /* */
    }
    suspenseGain = null;
  }
}

/** Looping bed on the fail / try-again screen. */
export async function startFailSuspenseFadeIn(
  fadeMs = 900,
  peak = 0.42,
): Promise<void> {
  const studio = ensureStudioAudio();
  if (!studio) return;
  stopFailSuspense();
  await resumeStudioAudio();
  const buf =
    bufferCache.get(URLS.failSuspense) ??
    (await decodeUrl(URLS.failSuspense));
  if (!buf) return;
  const src = studio.ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const g = studio.ctx.createGain();
  g.gain.value = 0;
  src.connect(g);
  g.connect(studio.playGain);
  const t0 = studio.ctx.currentTime;
  g.gain.linearRampToValueAtTime(peak, t0 + fadeMs / 1000);
  src.start();
  suspenseSource = src;
  suspenseGain = g;
}

/** Fade suspense out (e.g. into count-in); optional callback after stop. */
export function fadeOutFailSuspense(
  fadeMs = 650,
  onDone?: () => void,
): void {
  const studio = ensureStudioAudio();
  if (!suspenseGain || !studio) {
    stopFailSuspense();
    onDone?.();
    return;
  }
  const g = suspenseGain;
  const t0 = studio.ctx.currentTime;
  g.gain.cancelScheduledValues(t0);
  g.gain.setValueAtTime(g.gain.value, t0);
  g.gain.linearRampToValueAtTime(0, t0 + fadeMs / 1000);
  window.setTimeout(() => {
    stopFailSuspense();
    onDone?.();
  }, fadeMs + 40);
}

/** Play full count-in from t=0; pair transport with `PLAY_COUNTDOWN_GO_MS`. */
export async function startCountdownSequence(gain = 0.88): Promise<boolean> {
  const studio = ensureStudioAudio();
  if (!studio) return false;
  stopCountdownSequence();
  await resumeStudioAudio();
  const buf =
    bufferCache.get(COUNTDOWN_SEQUENCE_URL) ??
    (await decodeUrl(COUNTDOWN_SEQUENCE_URL));
  if (!buf) return false;
  const src = studio.ctx.createBufferSource();
  src.buffer = buf;
  const g = studio.ctx.createGain();
  g.gain.value = Math.max(0, Math.min(1, gain));
  src.connect(g);
  g.connect(studio.playGain);
  src.start(0);
  countdownSource = src;
  src.onended = () => {
    if (countdownSource === src) countdownSource = null;
  };
  return true;
}

function playOneShot(url: string, gain: number): void {
  const studio = ensureStudioAudio();
  if (!studio) return;
  void resumeStudioAudio();
  const buf = bufferCache.get(url);
  if (!buf) {
    void decodeUrl(url).then((decoded) => {
      if (decoded) playOneShot(url, gain);
    });
    return;
  }
  const src = studio.ctx.createBufferSource();
  src.buffer = buf;
  const g = studio.ctx.createGain();
  g.gain.value = Math.max(0, Math.min(1, gain));
  src.connect(g);
  g.connect(studio.playGain);
  src.start();
}

/** @deprecated use startCountdownSequence + PLAY_COUNTDOWN_GO_MS */
export function playCountdownStep(_step: 3 | 2 | 1): void {
  /* synthetic steps retired */
}

/** @deprecated */
export function playCountdownBeep(): void {}

/** Fallback if sequence file missing */
export function playGoHorn(): void {
  playOneShot(URLS.go, 0.85);
}

/** Wrong-answer sting during slow-mo fail. */
export function playRunFail(): void {
  playOneShot(URLS.failWrong, 0.78);
}

const RUN_WIN_GAIN = 0.88;

export function playRunWin(): void {
  playOneShot(URLS.win, RUN_WIN_GAIN);
}

/** Manual play — note entered burn without a hit. */
export function playNoteMiss(): void {
  playOneShot(URLS.miss, 0.62);
}