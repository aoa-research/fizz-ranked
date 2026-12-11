// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
/**
 * Q-014 / ID-R14 — settings authority routing (honesty labels only).
 * Mis-routed controls must refuse or demote to session-only in UI.
 */
export const SETTINGS_MATRIX = {
  session: [
    "preview speed",
    "layout / panel sizes",
    "scrub / transport position",
    "Ranked↔Studio shell tab",
    "tape view selection",
    "workbench focus wire",
  ],
  compose: ["draft BPM", "per-measure meter", "phase (COMPOSE accept)"],
  arr: ["lane", "mapping", "difficulty"],
  pubVer: ["publication pitch", "export speed", "publish / LevelVersion"],
} as const;

export type SettingsAuthority = keyof typeof SETTINGS_MATRIX;

export function authorityForSettingKey(key: string): SettingsAuthority | "unknown" {
  const k = key.toLowerCase();
  if (k.includes("bpm") || k.includes("meter") || k.includes("phase")) return "compose";
  if (k.includes("lane") || k.includes("mapping") || k.includes("difficulty")) return "arr";
  if (k.includes("publish") || k.includes("export") || k.includes("pitch")) return "pubVer";
  if (
    k.includes("scrub") ||
    k.includes("layout") ||
    k.includes("tape") ||
    k.includes("preview") ||
    k.includes("shell")
  ) {
    return "session";
  }
  return "unknown";
}