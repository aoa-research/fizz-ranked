import { isLevelHostMode, isLevelHostPath } from "./levelHostMode";

function levelHostActive(): boolean {
  return isLevelHostMode() || isLevelHostPath();
}

export function isBlockedDeskMediaUrl(url: string): boolean {
  const u = url.toLowerCase();
  if (u.includes("cole-game") || u.includes("/media/asu/")) return true;
  if (u.includes(".mid") || u.includes(".midi")) return true;
  if (u.includes("asu-ij") || u.includes("workbench/asu")) return true;
  if (u.includes("chart.mid")) return true;
  return false;
}

/** Level host: only published bundle video (plus blob: uploads). */
export function isAllowedLevelHostVideoUrl(url: string): boolean {
  const u = url.toLowerCase();
  if (u.startsWith("blob:")) return true;
  if (u.includes("/levels/") && (u.includes("/media/") || u.endsWith(".mov") || u.endsWith(".mp4") || u.endsWith(".webm"))) {
    return true;
  }
  return false;
}

function urlFromFetchInput(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function blockIfDeskMedia(url: string, kind: string): void {
  if (!levelHostActive()) return;
  if (isBlockedDeskMediaUrl(url)) {
    throw new Error(`level-host: blocked ${kind} (${url})`);
  }
}

let installed = false;

/** Block desk ASU / IJ MIDI loads while `/level-run` owns the session. */
export function installLevelHostNetworkGuard(): void {
  if (installed || typeof window === "undefined") return;
  if (!levelHostActive()) return;
  installed = true;

  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      blockIfDeskMedia(urlFromFetchInput(input), "fetch");
    } catch (err) {
      return Promise.reject(err);
    }
    return origFetch(input, init);
  };

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) {
    const href = typeof url === "string" ? url : url.href;
    blockIfDeskMedia(href, "xhr");
    return origOpen.call(this, method, url, async ?? true, username, password);
  };

  const origSetAttr = HTMLMediaElement.prototype.setAttribute;
  HTMLMediaElement.prototype.setAttribute = function (
    name: string,
    value: string,
  ) {
    if (
      name.toLowerCase() === "src" &&
      levelHostActive() &&
      isBlockedDeskMediaUrl(value)
    ) {
      console.warn("[level-host] blocked media src", value);
      return;
    }
    return origSetAttr.call(this, name, value);
  };
}