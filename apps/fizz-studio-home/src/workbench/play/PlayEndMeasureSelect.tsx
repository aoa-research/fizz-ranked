/** Cloud-autosaved play run end — measure dropdown beside desk Play. */
import { useMemo } from "react";
import {
  projectMetronomeStore,
  useProjectMetronome,
} from "../../session/projectMetronomeStore";
import { trackMeasureTimeline, useMakerDraft } from "../makerDraftStore";

function measureOptionNumber(measureId: string, index: number): string {
  const digits = measureId.replace(/\D/g, "");
  if (digits.length > 0) {
    const n = parseInt(digits, 10);
    if (Number.isFinite(n)) return String(n);
  }
  return String(index + 1);
}

export function PlayEndMeasureSelect() {
  const endMeasureId = useProjectMetronome((s) => s.playRun.endMeasureId);
  const bpm = useMakerDraft((d) => d.bpmSeed);
  const measures = useMakerDraft((d) => d.tracks[0]?.measures ?? []);

  const options = useMemo(() => {
    const timeline = trackMeasureTimeline(measures, bpm);
    return timeline.map((e, index) => ({
      id: e.measure.measure_id,
      label: measureOptionNumber(e.measure.measure_id, index),
    }));
  }, [measures, bpm]);

  if (options.length === 0) return null;

  const value = endMeasureId ?? "";

  return (
    <select
      className="play-end-measure"
      data-testid="play-end-measure"
      aria-label="Play end measure"
      title="Play stops at this measure (autosaved with composition)"
      value={value}
      onChange={(e) => {
        const v = e.target.value;
        projectMetronomeStore.setPlayEndMeasureId(v === "" ? null : v);
      }}
    >
      <option value="">All</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}