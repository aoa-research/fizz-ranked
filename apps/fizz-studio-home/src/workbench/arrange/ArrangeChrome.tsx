// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-15
// Fail hunt: Gate 0 ARR essay as product (photo)
import { memo } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { deskArrangement } from "../deskSnapshot";

type Lane = Record<string, unknown>;

export const ArrangeChrome = memo(function ArrangeChrome({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const arr = deskArrangement(snapshot);
  const lanes = (arr?.arrangement_lane as Lane[] | undefined) ?? [];
  const plane = arr ? String(arr.plane ?? "arrange") : "arrange";

  return (
    <section
      className="desk-arrange"
      data-region="desk-arrange"
      data-testid="desk-arrange"
      data-plane={plane}
    >
      <h2>Arrange</h2>
      <div className="lanes">
        {lanes.length === 0 ? (
          <span className="muted">none</span>
        ) : (
          lanes.map((lane) => (
            <button
              key={String(lane.arrangement_lane_id)}
              type="button"
              className="lane"
              data-testid="arrangement-lane"
              data-field="arrangement_lane_id"
            >
              {String(lane.arrangement_lane_id)}
              <span className="meta">
                {String(lane.difficulty ?? "")}
              </span>
            </button>
          ))
        )}
      </div>
      <style>{`
        .desk-arrange {
          padding: 8px 10px;
          font-size: 11px;
          border-right: 1px solid var(--border);
        }
        h2 {
          margin: 0 0 6px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .lanes { display: flex; flex-wrap: wrap; gap: 6px; }
        .lane {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          padding: 6px 8px;
          border: 1px solid var(--border);
          background: #0a0c10;
          color: var(--text);
          border-radius: 4px;
          font-size: 11px;
        }
        .meta { font-size: 10px; color: var(--muted); }
        .muted { color: var(--muted); }
      `}</style>
    </section>
  );
});
