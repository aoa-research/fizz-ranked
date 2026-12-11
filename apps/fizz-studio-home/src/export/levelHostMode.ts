/** True while `/level-run` owns media — blocks desk project restore + ASU kit. */
let active = false;

export function setLevelHostMode(on: boolean): void {
  active = on;
}

export function isLevelHostMode(): boolean {
  return active;
}

export function isLevelHostPath(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.pathname.includes("/level-run");
}