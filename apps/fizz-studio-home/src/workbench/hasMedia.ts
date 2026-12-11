// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
/** Author media = attached source the user owns — not fixture/probe placeholders. */
import type { SnapshotEnvelope } from "../adapter/types";
import { authorMediaStore } from "../media/authorMediaStore";
import { deskSourceDeck } from "./deskSnapshot";

export function hasAuthorMedia(snapshot: SnapshotEnvelope | undefined): boolean {
  if (authorMediaStore.getState().video) return true;

  const deck = deskSourceDeck(snapshot);
  const sourceId = deck ? String(deck.source_id ?? "") : "";
  if (!sourceId || sourceId === "—") return false;
  const lower = sourceId.toLowerCase();
  if (lower.includes("fixture")) return false;
  if (lower.includes("probe")) return false;
  if (lower.startsWith("fixture-src")) return false;
  if (lower === "local-source-1") return false;
  return true;
}
