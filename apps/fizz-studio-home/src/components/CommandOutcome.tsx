// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-14
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import type { LastCommandUi } from "../adapter/types";

/** Never present adapter outcomes as optimistic Accepted domain truth. */
export function CommandOutcome({ last }: { last: LastCommandUi | undefined }) {
  if (!last) return null;
  const isAccepted = last.outcome_tag === "accepted";
  return (
    <span
      className="command-outcome"
      data-testid="command-outcome"
      data-outcome={last.outcome_tag}
    >
      {last.outcome_tag}
      {last.outcome_code ? ` · ${last.outcome_code}` : ""}
      {isAccepted ? " (adapter-reported; not optimistic UI)" : ""}
      <style>{`
        .command-outcome {
          font-family: ui-monospace, monospace;
          font-size: 11px;
          color: ${isAccepted ? "var(--ok)" : "var(--muted)"};
        }
      `}</style>
    </span>
  );
}