/** Static level codes → public bundle paths (adhoc until API + R2). */

export type WebLevelEntry = {
  code: string;
  title: string;
  /** URL prefix, e.g. /levels/asu-alpha */
  bundleBase: string;
  projectFile: string;
};

export const WEB_LEVELS: Record<string, WebLevelEntry> = {
  "asu-alpha": {
    code: "asu-alpha",
    title: "ASU Alpha",
    bundleBase: "/levels/asu-alpha",
    projectFile: "project.fizzproj",
  },
};

export function resolveWebLevel(code: string): WebLevelEntry | null {
  return WEB_LEVELS[code] ?? null;
}