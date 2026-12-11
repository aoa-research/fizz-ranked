// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-09
// Fail hunt: Gate 0 Q-013 essay in Advanced (photo compose-accept.png)
import { useState } from "react";
import { CommandOutcome } from "../../components/CommandOutcome";
import { useStudio } from "../../studio/StudioContext";

export function MutationRoundTrip() {
  const { snapshot, sendCommand, lastCommand, lastWitness } = useStudio();
  const [draftMeterNum, setDraftMeterNum] = useState("4");

  const measureId =
    (snapshot?.desk as Record<string, Record<string, string>> | undefined)
      ?.active_measure?.measure_id ?? "m1";

  return (
    <section
      className="desk-mutation"
      data-region="desk-mutation-proof"
      data-testid="desk-mutation-proof"
    >
      <div className="row">
        <label>
          Meter
          <input
            type="text"
            value={draftMeterNum}
            onChange={(e) => setDraftMeterNum(e.target.value)}
          />
        </label>
        <button
          type="button"
          data-testid="mutation-submit"
          onClick={() =>
            sendCommand("ui-intent.author-measure", "measure-workbench", {
              measure_id: measureId,
              local_meter: { num: Number(draftMeterNum), den: 4 },
            })
          }
        >
          Apply meter
        </button>
      </div>
      <CommandOutcome last={lastCommand} />
      {lastWitness && (
        <p className="witness" data-testid="mutation-witness">
          {String(
            (lastWitness as { mutation_operation?: string }).mutation_operation ??
              "mutation",
          )}
          {(lastWitness as { refusal_code?: string | null }).refusal_code
            ? ` · refused ${String((lastWitness as { refusal_code?: string }).refusal_code)}`
            : " · ok"}
        </p>
      )}
      <style>{`
        .desk-mutation {
          padding: 8px 0;
          font-size: 11px;
        }
        .row {
          display: flex;
          gap: 8px;
          align-items: flex-end;
          margin-bottom: 6px;
        }
        label {
          display: flex;
          flex-direction: column;
          gap: 2px;
          color: var(--muted);
          font-size: 10px;
        }
        input { width: 48px; }
        .witness {
          margin-top: 6px;
          font-size: 10px;
          color: var(--muted);
        }
      `}</style>
    </section>
  );
}
