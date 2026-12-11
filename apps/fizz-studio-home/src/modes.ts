/** Route chrome aliases → adapter `ShellSurfaceFocus` wire ids (session-only). */
export const WORK_MODES = ["source", "measure", "link", "preview", "tape"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

const MODE_TO_WIRE: Record<WorkMode, string> = {
  source: "source-deck",
  measure: "measure-workbench",
  link: "transient-link-lane",
  preview: "delivery-preview",
  tape: "live-level-tape",
};

const WIRE_TO_MODE: Record<string, WorkMode> = Object.fromEntries(
  WORK_MODES.map((m) => [MODE_TO_WIRE[m], m]),
) as Record<string, WorkMode>;

export function modeToWireId(mode: WorkMode): string {
  return MODE_TO_WIRE[mode];
}

export function wireIdToMode(wireId: string): WorkMode | undefined {
  return WIRE_TO_MODE[wireId];
}

export function parseWorkMode(raw: string | undefined): WorkMode | undefined {
  if (!raw) return undefined;
  return WORK_MODES.includes(raw as WorkMode) ? (raw as WorkMode) : undefined;
}

export const MODE_LABELS: Record<WorkMode, string> = {
  source: "Source deck",
  measure: "Measure workbench",
  link: "Transient link",
  preview: "Delivery preview",
  tape: "Live level tape",
};