// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import type { HomeOpenResponse, ProjectOpenResponse } from "../adapter/types";

export function sessionProjectGuidFromOpen(
  data: ProjectOpenResponse | HomeOpenResponse,
): string {
  if ("project_guid" in data && typeof data.project_guid === "string") {
    return data.project_guid;
  }
  if ("fixture_id" in data) {
    return data.fixture_id;
  }
  return "";
}