/** Static level codes → public bundle paths (adhoc until API + R2). */

export type WebLevelEntry = {
  code: string;
  title: string;
  /** URL prefix, e.g. /levels/asu-girlfriend */
  bundleBase: string;
  projectFile: string;
};

export const WEB_LEVELS: Record<string, WebLevelEntry> = {
  "asu-girlfriend": {
    code: "asu-girlfriend",
    title: "ASU Girlfriend",
    bundleBase: "/levels/asu-girlfriend",
    projectFile: "project.fizzproj",
  },
};

/** Legacy slugs → canonical level code. */
const LEVEL_CODE_ALIASES: Record<string, string> = {
  "asu-alpha": "asu-girlfriend",
};

export function resolveWebLevel(code: string): WebLevelEntry | null {
  const key = LEVEL_CODE_ALIASES[code] ?? code;
  return WEB_LEVELS[key] ?? null;
}