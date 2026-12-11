/** Owner ASCII region ids (GB5-PRIM-030); TransportRegion lives in ShellLayout. */
export const DESK_REGION_IDS = [
  "desk-breadcrumb",
  "desk-object-tree",
  "desk-video",
  "desk-composition-board",
  "desk-inspector",
  "desk-source-deck",
  "desk-active-measure",
  "desk-delivery",
  "desk-tape",
  "desk-arrange",
  "desk-mutation-proof",
] as const;

export type DeskRegionId = (typeof DESK_REGION_IDS)[number];