// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import {
  adapterBaseUrl,
  COMMAND_SCHEMA,
  JOURNEY_FIXTURE_ID,
} from "../constants";
import type {
  CommandResponse,
  ComposeCreateAltResponse,
  HomeOpenResponse,
  IngestMidiImportResponse,
  IngestSourceAttachResponse,
  ProjectOpenResponse,
  ProjectsListResponse,
  PublishReadinessResponse,
  SessionFocusResponse,
  SessionQueryResponse,
  DocumentEmptinessResponse,
  DocumentListResponse,
  DocumentProposeResponse,
  SnapshotEnvelope,
} from "./types";

export class AdapterError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "AdapterError";
  }
}

async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  if (!res.ok) {
    throw new AdapterError(
      `Adapter ${res.status}: ${text || res.statusText}`,
      res.status,
      parsed,
    );
  }
  return parsed as T;
}

function base(): string {
  return adapterBaseUrl().replace(/\/$/, "");
}

export async function fetchHealth(): Promise<{ status: string }> {
  const res = await fetch(`${base()}/v1/health`);
  return readJson(res);
}

export async function fetchSnapshot(): Promise<SnapshotEnvelope> {
  const res = await fetch(`${base()}/v1/snapshot`);
  return readJson(res);
}

export async function fetchProjects(): Promise<ProjectsListResponse> {
  const res = await fetch(`${base()}/v1/projects`);
  return readJson(res);
}

export async function openProjectByGuid(
  projectGuid: string,
): Promise<ProjectOpenResponse> {
  const res = await fetch(`${base()}/v1/projects/${projectGuid}/open`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  return readJson(res);
}

/** Compat only — prefer `openProjectByGuid`. */
export async function openHome(
  fixtureId = JOURNEY_FIXTURE_ID,
): Promise<HomeOpenResponse> {
  const res = await fetch(`${base()}/v1/home/open`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ fixture_id: fixtureId }),
  });
  return readJson(res);
}

export async function postSessionFocus(
  surfaceId: string,
): Promise<SessionFocusResponse> {
  const res = await fetch(`${base()}/v1/session/focus`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ surface_id: surfaceId }),
  });
  return readJson(res);
}

/** Session/query class — not semantic command / not Accepted domain state. */
export async function postSessionQuery(body: {
  op: "inspect" | "scrub";
  source_us?: number;
}): Promise<SessionQueryResponse> {
  const res = await fetch(`${base()}/v1/session/query`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson(res);
}

export async function fetchPublishReadiness(): Promise<PublishReadinessResponse> {
  const res = await fetch(`${base()}/v1/publish/readiness`);
  return readJson(res);
}

export async function postIngestSourceAttach(body: {
  source_id: string;
  rights_state?: string;
}): Promise<IngestSourceAttachResponse> {
  const res = await fetch(`${base()}/v1/ingest/source/attach`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson(res);
}

export async function postIngestMidiImport(body: {
  alt_id: string;
  midi_fixture?: string;
}): Promise<IngestMidiImportResponse> {
  const res = await fetch(`${base()}/v1/ingest/midi/import`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson(res);
}

export async function postComposeCreateAlt(body: {
  alt_id: string;
  seed?: string;
}): Promise<ComposeCreateAltResponse> {
  const res = await fetch(`${base()}/v1/compose/create-alt`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson(res);
}

export async function postCommand(req: {
  intent_wire_id: string;
  surface_focus_wire_id: string;
  base_revision_id: string;
  body?: Record<string, unknown>;
  idempotency_key?: string;
}): Promise<CommandResponse> {
  const res = await fetch(`${base()}/v1/command`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      schema: COMMAND_SCHEMA,
      actor: "studio-web",
      ...req,
    }),
  });
  return readJson(res);
}

/** Chain head for mutating commands — from Rust snapshot presentation only. */
export function baseRevisionIdFromSnapshot(snap: SnapshotEnvelope): string {
  const pres = snap.presentation;
  const wire = pres.wireframe_assembly_id;
  if (typeof wire === "string" && wire.length > 0) {
    return wire;
  }
  const head = pres.project_head_id;
  if (typeof head === "string" && head.length > 0) {
    return head;
  }
  return "";
}

export async function fetchDocumentEmptiness(
  projectGuid: string,
): Promise<DocumentEmptinessResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/emptiness`,
  );
  return readJson(res);
}

export type DocumentListFamily =
  | "sources"
  | "compositions"
  | "markers"
  | "alignments"
  | "arrangements"
  | "exports";

export async function fetchDocumentList(
  projectGuid: string,
  family: DocumentListFamily,
): Promise<DocumentListResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/${family}`,
  );
  return readJson(res);
}

export async function postDocumentAttachSource(
  projectGuid: string,
  body: {
    source_id: string;
    media_kind: string;
    locator: string;
    rights_state?: string;
  },
): Promise<DocumentProposeResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/sources/attach`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  return readJson(res);
}

export async function postDocumentCreateCompositionAlt(
  projectGuid: string,
  body?: { initial_body_json?: string; acceptance_label?: string },
): Promise<DocumentProposeResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/compositions/create-alt`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    },
  );
  return readJson(res);
}

export async function postDocumentManualMarker(
  projectGuid: string,
  body: { marker_id: string; label: string; source_us: number },
): Promise<DocumentProposeResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/markers`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  return readJson(res);
}

export async function postDocumentCreateAlignmentAlt(
  projectGuid: string,
  body: { composition_revision_id: string; initial_body_json?: string },
): Promise<DocumentProposeResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/alignments/create-alt`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        initial_body_json: "{}",
        ...body,
      }),
    },
  );
  return readJson(res);
}

export async function postDocumentCreateArrangementAlt(
  projectGuid: string,
  body: {
    composition_revision_id: string;
    alignment_revision_id: string;
    initial_lane_json?: string;
  },
): Promise<DocumentProposeResponse> {
  const res = await fetch(
    `${base()}/v1/projects/${encodeURIComponent(projectGuid)}/document/arrangements/create-alt`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        initial_lane_json: "{}",
        ...body,
      }),
    },
  );
  return readJson(res);
}

export function projectionLabels(
  snap: SnapshotEnvelope,
): { key: string; label: string }[] {
  const surfaces = snap.presentation.projection_surfaces;
  if (!surfaces || typeof surfaces !== "object") {
    return [];
  }
  return Object.entries(surfaces as Record<string, Record<string, unknown>>).map(
    ([key, meta]) => {
      const tape = meta.tape_state_label;
      const kind = meta.projection_kind;
      const parts = [key];
      if (typeof kind === "string") parts.push(kind);
      if (typeof tape === "string") parts.push(`tape:${tape}`);
      return { key, label: parts.join(" · ") };
    },
  );
}