/**
 * Studio-home logger — console + in-memory ring for ErrorBoundary / check scripts.
 * Prefer this over bare console.* so crashes are greppable without a browser.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogEntry = {
  t: number;
  level: LogLevel;
  scope: string;
  message: string;
  detail?: unknown;
};

const RING_MAX = 200;
const ring: LogEntry[] = [];
const listeners = new Set<() => void>();

function push(entry: LogEntry) {
  ring.push(entry);
  if (ring.length > RING_MAX) ring.splice(0, ring.length - RING_MAX);
  for (const l of listeners) l();
}

function emit(
  level: LogLevel,
  scope: string,
  message: string,
  detail?: unknown,
) {
  const entry: LogEntry = { t: Date.now(), level, scope, message, detail };
  push(entry);
  const line = `[fizz-studio/${scope}] ${message}`;
  if (level === "error") console.error(line, detail ?? "");
  else if (level === "warn") console.warn(line, detail ?? "");
  else if (level === "debug") console.debug(line, detail ?? "");
  else console.info(line, detail ?? "");
}

export const logger = {
  debug(scope: string, message: string, detail?: unknown) {
    emit("debug", scope, message, detail);
  },
  info(scope: string, message: string, detail?: unknown) {
    emit("info", scope, message, detail);
  },
  warn(scope: string, message: string, detail?: unknown) {
    emit("warn", scope, message, detail);
  },
  error(scope: string, message: string, detail?: unknown) {
    emit("error", scope, message, detail);
  },
  /** Catch + log; rethrows unless `swallow`. */
  capture(
    scope: string,
    err: unknown,
    message = "uncaught",
    swallow = false,
  ): void {
    const detail =
      err instanceof Error
        ? { name: err.name, message: err.message, stack: err.stack }
        : err;
    emit("error", scope, message, detail);
    if (!swallow) throw err;
  },
  entries(): readonly LogEntry[] {
    return ring;
  },
  clear() {
    ring.length = 0;
    for (const l of listeners) l();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Dump last N lines as plain text (for overlay / CLI). */
  dump(limit = 40): string {
    return ring
      .slice(-limit)
      .map((e) => {
        const ts = new Date(e.t).toISOString().slice(11, 23);
        const extra =
          e.detail === undefined
            ? ""
            : ` ${typeof e.detail === "string" ? e.detail : JSON.stringify(e.detail)}`;
        return `${ts} ${e.level.toUpperCase()} [${e.scope}] ${e.message}${extra}`;
      })
      .join("\n");
  },
};

/** Install window handlers once (main.tsx). */
export function installGlobalErrorLogging(): void {
  if (typeof window === "undefined") return;
  const w = window as Window & { __fizzLogInstalled?: boolean };
  if (w.__fizzLogInstalled) return;
  w.__fizzLogInstalled = true;

  window.addEventListener("error", (ev) => {
    logger.error("window", ev.message || "error", {
      filename: ev.filename,
      lineno: ev.lineno,
      colno: ev.colno,
      stack: ev.error?.stack,
    });
  });
  window.addEventListener("unhandledrejection", (ev) => {
    logger.error("window", "unhandledrejection", {
      reason:
        ev.reason instanceof Error
          ? { message: ev.reason.message, stack: ev.reason.stack }
          : ev.reason,
    });
  });
  logger.info("boot", "global error logging installed");
}
