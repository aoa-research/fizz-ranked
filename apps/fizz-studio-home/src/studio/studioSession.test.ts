import { describe, expect, it } from "vitest";
import {
  JOURNEY_FIXTURE_ID,
  JOURNEY_SEMANTIC_DIGEST_PIN,
  SEEDED_JOURNEY_PROJECT_GUID,
} from "../constants";
import { sessionProjectGuidFromOpen } from "./studioSession";

const snapshot = {
  schema: "fizz-studio-adapter-snapshot/v1",
  semantic_snapshot_digest: JOURNEY_SEMANTIC_DIGEST_PIN,
  presentation: {},
  object_tree: {},
  inspector: {},
  navigation_focus: {},
  surface_focus: {
    surface_id: "transport",
    primary_coordinate_space: "composition_time",
  },
};

describe("sessionProjectGuidFromOpen", () => {
  it("uses catalog project_guid for header identity", () => {
    expect(
      sessionProjectGuidFromOpen({
        loaded: true,
        project_guid: SEEDED_JOURNEY_PROJECT_GUID,
        selection_load: true,
        mutation_outcome: "not-applicable",
        snapshot,
      }),
    ).toBe(SEEDED_JOURNEY_PROJECT_GUID);
  });

  it("does not use fixture slug when project_guid present on compat open", () => {
    expect(
      sessionProjectGuidFromOpen({
        loaded: true,
        fixture_id: JOURNEY_FIXTURE_ID,
        project_guid: SEEDED_JOURNEY_PROJECT_GUID,
        selection_load: true,
        mutation_outcome: "not-applicable",
        snapshot,
      }),
    ).toBe(SEEDED_JOURNEY_PROJECT_GUID);
  });
});