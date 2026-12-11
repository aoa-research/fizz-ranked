import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { JOURNEY_SEMANTIC_DIGEST_PIN, SEEDED_JOURNEY_PROJECT_GUID } from "../constants";
import { sessionProjectGuidFromOpen } from "../studio/studioSession";

const bannerSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "DigestBanner.tsx"),
  "utf8",
);

/** GB5E-PRIM-032 — header guid + digest behind disclosure. */
describe("DigestBanner guid chrome", () => {
  it("header-guid value matches seeded catalog guid after guid open", () => {
    const headerGuid = sessionProjectGuidFromOpen({
      loaded: true,
      project_guid: SEEDED_JOURNEY_PROJECT_GUID,
      selection_load: true,
      mutation_outcome: "not-applicable",
      snapshot: {
        schema: "fizz-studio-adapter-snapshot/v1",
        semantic_snapshot_digest: "811ea7027bf4363a83759cf217a007a1cbd77256753c6db93978fc7dfc0b37a1",
        presentation: {},
        object_tree: {},
        inspector: {},
        navigation_focus: {},
        surface_focus: {
          surface_id: "transport",
          primary_coordinate_space: "composition_time",
        },
      },
    });
    expect(headerGuid).toBe(SEEDED_JOURNEY_PROJECT_GUID);
    expect(headerGuid).not.toBe("asu-instrument-journey");
  });

  it("keeps digest test id inside Developer/Witness disclosure only", () => {
    expect(bannerSource).toContain('data-testid="witness-disclosure"');
    expect(bannerSource).toContain('data-testid="digest-text"');
    const disclosureIdx = bannerSource.indexOf("witness-disclosure");
    const digestIdx = bannerSource.indexOf('data-testid="digest-text"');
    expect(disclosureIdx).toBeGreaterThan(-1);
    expect(digestIdx).toBeGreaterThan(disclosureIdx);
    expect(bannerSource).not.toMatch(
      /digest-value[\s\S]*header[\s\S]*without disclosure/,
    );
  });

  it("pin compare uses journey digest constant under disclosure", () => {
    expect(bannerSource).toContain("JOURNEY_SEMANTIC_DIGEST_PIN.slice(0, 12)");
    expect(bannerSource).toContain("data-testid=\"digest-pin-status\"");
    expect(JOURNEY_SEMANTIC_DIGEST_PIN.length).toBe(64);
  });
});