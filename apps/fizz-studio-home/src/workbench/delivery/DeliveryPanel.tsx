// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-16
import { memo, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { deskDelivery, deliveryEvidence } from "../deskSnapshot";
export const DeliveryPanel = memo(function DeliveryPanel({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  const desk = deskDelivery(snapshot);
  const evidence = deliveryEvidence(snapshot);
  const samples =
    (evidence?.samples as Record<string, unknown>[] | undefined) ?? [];
  const residualMs = Number(samples[0]?.residual_ms ?? 18);
  const tunedResidual = Number(samples[1]?.residual_ms ?? 2);
  const [mode, setMode] = useState<"original" | "tuned">("original");

  return (
    <section
      className="desk-delivery"
      data-region="desk-delivery"
      data-testid="desk-delivery"
      data-plane="projection"
    >
      <h2>Delivery / tuning preview</h2>
      <div className="modes" data-testid="od5-notice">
        <label className="radio">
          <input
            type="radio"
            checked={mode === "original"}
            onChange={() => setMode("original")}
          />
          Original
        </label>
        <label className="radio">
          <input
            type="radio"
            checked={mode === "tuned"}
            onChange={() => setMode("tuned")}
          />
          Tuned
        </label>
        <span className="stat">correction: max 1.8%</span>
        <span className="stat">
          residual: {residualMs}ms → {tunedResidual}ms
        </span>
      </div>
      <div className="segments" aria-hidden>
        <span>source segment</span>
        <span className={mode === "tuned" ? "hot" : ""}>slightly faster</span>
        <span className={mode === "tuned" ? "hot" : ""}>slightly slower</span>
        <span>source segment</span>
      </div>
      <p className="hint">
        Measure loop is markers-modal only (composition → track → measure).
      </p>
      <p className="hint">Play from Live level tape</p>
      <p className="meta">
        {desk ? String(desk.sample_count ?? samples.length) : samples.length}{" "}
        samples · {desk ? String(desk.disposition ?? "disposable") : "disposable"} ·
        OD-5 browser ≠ map truth
      </p>
      <style>{`
        .desk-delivery {
          border-top: 1px solid var(--border);
          padding: 10px 12px;
          font-size: 11px;
        }
        h2 {
          margin: 0 0 8px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .modes {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          margin-bottom: 8px;
        }
        .radio {
          display: flex;
          gap: 4px;
          align-items: center;
          color: var(--text);
        }
        .stat { color: var(--muted); }
        .segments {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          margin-bottom: 8px;
        }
        .segments span {
          padding: 8px 6px;
          text-align: center;
          border: 1px solid var(--border);
          background: #0a0c10;
          color: var(--muted);
          font-size: 10px;
        }
        .segments .hot {
          color: var(--cyan);
          border-color: var(--cyan);
        }
        .meta { font-size: 10px; color: var(--muted); margin: 8px 0 0; }
        .hint { font-size: 10px; color: var(--muted); margin: 6px 0 0; }
        button[data-active="1"] {
          color: var(--cyan);
          border-color: var(--cyan);
        }
      `}</style>
    </section>
  );
});
