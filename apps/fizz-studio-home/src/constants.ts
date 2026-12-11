/** Live UX lifecycle companion — chrome chip only; not an ontology pin. */
export const LIFECYCLE_VERSION = "v0.2.005e.1";

/** Rust-produced journey digest pin — string-compare only; never recompute in TS. */
export const JOURNEY_SEMANTIC_DIGEST_PIN =
  "811ea7027bf4363a83759cf217a007a1cbd77256753c6db93978fc7dfc0b37a1";

export const JOURNEY_FIXTURE_ID = "asu-instrument-journey";

/** Catalog host address for journey fixture (005c seeded row). */
export const SEEDED_JOURNEY_PROJECT_GUID =
  "6982c608-4fd6-520f-92ad-d6a57e7748fa";

export const SNAPSHOT_SCHEMA = "fizz-studio-adapter-snapshot/v1";
export const COMMAND_SCHEMA = "fizz-studio-adapter-command/v1";

export const BRAND_CYAN = "#49EEFC";

export function adapterBaseUrl(): string {
  const env =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_STUDIO_ADAPTER_URL
      : undefined;
  return (env as string | undefined) ?? "http://127.0.0.1:3010";
}

export function digestMatchesPin(digest: string | undefined): boolean {
  return digest === JOURNEY_SEMANTIC_DIGEST_PIN;
}