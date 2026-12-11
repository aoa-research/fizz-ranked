// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02,UL-15
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { JOURNEY_FIXTURE_ID } from "../constants";

const CATALOG_PROJECT_GUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True when a route param is an opaque catalog UUID (not a fixture slug). */
export function isCatalogProjectGuid(param: string): boolean {
  return CATALOG_PROJECT_GUID_RE.test(param);
}

/** Fixture pack ids must not be treated as `/studio/project/:…` identity. */
export function isFixtureSlugRouteRefusal(param: string): boolean {
  if (isCatalogProjectGuid(param)) {
    return false;
  }
  return param === JOURNEY_FIXTURE_ID || param.length > 0;
}