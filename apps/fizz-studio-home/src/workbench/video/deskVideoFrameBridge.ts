/** Single desk 16:9 frame + author video — play modal binds here (no duplicate stage). */

let frameEl: HTMLDivElement | null = null;
let authorVideoEl: HTMLVideoElement | null = null;
let blurVideoEl: HTMLVideoElement | null = null;

export function registerDeskVideoFrame(el: HTMLDivElement | null): void {
  frameEl = el;
}

export function getDeskVideoFrame(): HTMLDivElement | null {
  return frameEl;
}

export function registerDeskAuthorVideo(el: HTMLVideoElement | null): void {
  authorVideoEl = el;
}

export function getDeskAuthorVideo(): HTMLVideoElement | null {
  return authorVideoEl;
}

export function registerDeskBlurVideo(el: HTMLVideoElement | null): void {
  blurVideoEl = el;
}

export function getDeskBlurVideo(): HTMLVideoElement | null {
  return blurVideoEl;
}

let retryRun: (() => void) | null = null;
let abortRun: (() => void) | null = null;

export function setPlayRunRetry(fn: (() => void) | null): void {
  retryRun = fn;
}

export function triggerPlayRunRetry(): void {
  retryRun?.();
}

export function setPlayRunAbort(fn: (() => void) | null): void {
  abortRun = fn;
}

export function triggerPlayRunAbort(): void {
  abortRun?.();
}