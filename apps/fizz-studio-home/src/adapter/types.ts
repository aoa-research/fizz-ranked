// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
export type SnapshotEnvelope = {
  schema: string;
  semantic_snapshot_digest: string;
  presentation: Record<string, unknown>;
  object_tree: Record<string, unknown>;
  inspector: Record<string, unknown>;
  navigation_focus: Record<string, unknown>;
  surface_focus: { surface_id: string; primary_coordinate_space: string };
  desk?: Record<string, unknown>;
  representation_bindings?: Record<string, unknown>;
  tape_projection_body?: Record<string, unknown>;
  delivery_preview_evidence?: Record<string, unknown>;
};

export type ProjectBootstrap = {
  kind: "fixture";
  fixture_id: string;
} | {
  kind: "local_path";
  local_path: string;
};

export type ProjectRow = {
  project_guid: string;
  display_name: string;
  rights_state: string;
  bootstrap: ProjectBootstrap;
  created_at: string;
  updated_at: string;
};

export type ProjectsListResponse = {
  projects: ProjectRow[];
  catalog_read: boolean;
};

export type ProjectOpenResponse = {
  loaded: boolean;
  project_guid: string;
  selection_load: boolean;
  mutation_outcome: string;
  accepted?: boolean;
  snapshot: SnapshotEnvelope;
};

export type HomeOpenResponse = {
  loaded: boolean;
  fixture_id: string;
  project_guid?: string;
  selection_load: boolean;
  mutation_outcome: string;
  snapshot: SnapshotEnvelope;
  compat?: boolean;
  deprecated?: string;
};

export type SessionFocusResponse = {
  surface_focus: { surface_id: string; primary_coordinate_space: string };
  semantic_snapshot_digest: string;
  session_only: boolean;
};

export type CommandResponse = {
  outcome_tag: string;
  outcome_code?: string;
  snapshot?: SnapshotEnvelope;
  witness?: Record<string, unknown>;
  result_witness?: Record<string, unknown>;
};

export type SessionQueryResponse = {
  schema?: string;
  session_only: boolean;
  digest_unchanged?: boolean;
  semantic_snapshot_digest?: string;
  outcome?: string;
  inspector?: Record<string, unknown>;
  scrub?: { source_us: number; waveform_axis?: string };
  session?: { source_us?: number };
};

export type PublishReadinessResponse = {
  ready: boolean;
  refusal_code?: string | null;
  rights_state?: string;
  alignment_accepted?: boolean;
  fixture_seeded_preview_only?: boolean;
  semantic_snapshot_digest?: string | null;
  delivery_map_refusal_codes?: string[];
};

export type IngestSourceAttachResponse = {
  attached: boolean;
  source_id: string;
  rights_state: string;
  mutation_outcome: string;
  semantic_snapshot_digest: string;
};

export type IngestMidiImportResponse = {
  imported: boolean;
  draft_only: boolean;
  accepted: boolean;
  composition_alt: {
    alt_id: string;
    revision_id: string;
    label: string;
  };
  rights_state: string;
  semantic_snapshot_digest: string;
};

export type ComposeCreateAltResponse = {
  created: boolean;
  alt_id: string;
  revision_id: string;
  base_composition_head?: string;
  accepted: boolean;
  semantic_snapshot_digest: string;
};

export type LastCommandUi = {
  outcome_tag: string;
  outcome_code?: string;
  at: string;
  priorDigest?: string;
  nextDigest?: string;
};

export type IngestUiOutcome = {
  kind: "attach" | "midi" | "create-alt";
  label: string;
  mutation: string;
  accepted: boolean;
  at: string;
  error?: string;
};

export type DocumentPanelState = {
  state: "none" | "populated";
  capability: string;
};

export type DocumentEmptinessProbes = {
  source_count: number;
  candidate_count: number;
  manual_marker_count: number;
  composition_alt_count: number;
  alignment_alt_count: number;
  arrangement_alt_count: number;
  export_count: number;
};

export type DocumentEmptinessResponse = {
  schema: string;
  project_guid: string;
  probes: DocumentEmptinessProbes;
  panels: Record<string, DocumentPanelState>;
};

export type DocumentListResponse = {
  schema: string;
  family: string;
  project_guid: string;
  items: unknown[];
};

export type DocumentProposeResponse = {
  schema: string;
  propose: string;
  refused?: boolean;
  code?: string;
  error?: string;
  mutation_outcome?: string;
  accepted?: boolean;
};