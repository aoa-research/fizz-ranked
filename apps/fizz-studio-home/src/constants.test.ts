import { describe, expect, it } from "vitest";
import {
  digestMatchesPin,
  JOURNEY_SEMANTIC_DIGEST_PIN,
} from "./constants";

describe("journey digest pin", () => {
  it("string-compares to pinned constant without recomputing", () => {
    const adapterDigest = JOURNEY_SEMANTIC_DIGEST_PIN;
    expect(digestMatchesPin(adapterDigest)).toBe(true);
    expect(digestMatchesPin("deadbeef")).toBe(false);
  });

  it("pin length is full hex digest", () => {
    expect(JOURNEY_SEMANTIC_DIGEST_PIN).toMatch(/^[a-f0-9]{64}$/);
  });
});