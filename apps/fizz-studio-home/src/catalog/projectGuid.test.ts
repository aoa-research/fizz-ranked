import { describe, expect, it } from "vitest";
import { JOURNEY_FIXTURE_ID, SEEDED_JOURNEY_PROJECT_GUID } from "../constants";
import { isCatalogProjectGuid, isFixtureSlugRouteRefusal } from "./projectGuid";

describe("catalog project guid routing", () => {
  it("accepts seeded journey catalog guid", () => {
    expect(isCatalogProjectGuid(SEEDED_JOURNEY_PROJECT_GUID)).toBe(true);
    expect(isFixtureSlugRouteRefusal(SEEDED_JOURNEY_PROJECT_GUID)).toBe(false);
  });

  it("refuses fixture slug as route identity", () => {
    expect(isCatalogProjectGuid(JOURNEY_FIXTURE_ID)).toBe(false);
    expect(isFixtureSlugRouteRefusal(JOURNEY_FIXTURE_ID)).toBe(true);
  });

  it("refuses arbitrary non-uuid path segments", () => {
    expect(isFixtureSlugRouteRefusal("not-a-guid")).toBe(true);
  });
});