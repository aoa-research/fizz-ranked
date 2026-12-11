// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-17
// Fail hunt: Gate 0 publish essay (photo ingest-open.png)
import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  measureMarkerEditStore,
  useMeasureMarkerEdit,
} from "../session/measureMarkerEditStore";
import { useStudio } from "../studio/StudioContext";
import { downloadFizzProjExport } from "../export/buildFizzProjExport";
import { draftMarkerMappingExportOk } from "../workbench/markers/markerNoteMap";
import { useMakerDraft } from "../workbench/makerDraftStore";

export function PublishChrome() {
  const {
    publishReadiness,
    refreshPublishReadiness,
    sendCommand,
    lastCommand,
  } = useStudio();
  const draft = useMakerDraft((s) => s);
  const markerEpoch = useMeasureMarkerEdit(
    (s) =>
      `${s.selectedMarkerId ?? ""}:${Object.keys(s.byTrackMeasure)
        .map((id) => `${id}:${s.byTrackMeasure[id]!.markers.length}`)
        .join("|")}`,
  );

  const mapping = useMemo(
    () =>
      draftMarkerMappingExportOk(draft, (trackId, measureId) =>
        measureMarkerEditStore.markersFor(trackId, measureId),
      ),
    [draft, markerEpoch],
  );

  const adapterReady = publishReadiness?.ready === true;
  const ready = adapterReady && mapping.ok;
  const refusal = !mapping.ok
    ? mapping.refusal
    : publishReadiness?.refusal_code;

  return (
    <section className="publish" data-authority="PUB" data-testid="versions-export">
      <div className="status">
        <span>{ready ? "Ready" : "Blocked"}</span>
        {refusal && <span className="refusal">{refusal}</span>}
      </div>
      {!mapping.ok ? (
        <p className="map-block" data-testid="export-unmapped-block">
          Cannot export: unmapped markers or beats
          {mapping.detail.length
            ? ` (${mapping.detail
                .map(
                  (d) =>
                    `${d.measureId}: ${d.orphanMarkers}mk/${d.orphanNotes}notes`,
                )
                .join(", ")})`
            : ""}
          . Pair every note with a marker on the measure wave.
        </p>
      ) : null}
      <div className="actions">
        <button
          type="button"
          data-testid="export-fizzproj"
          onClick={() => downloadFizzProjExport()}
          title="Canonical .fizzproj with desk draft + markers in view.studioHome"
        >
          Export .fizzproj
        </button>
        <button
          type="button"
          onClick={() => sendCommand("ui-intent.preview-delivery", "delivery-preview")}
        >
          Preview
        </button>
        <button
          type="button"
          onClick={() => {
            if (!ready) return;
            sendCommand("ui-intent.publish", "delivery-preview");
          }}
          disabled={!ready}
          data-testid="export-publish"
        >
          Publish
        </button>
        <button type="button" className="ghost" onClick={() => refreshPublishReadiness()}>
          Refresh
        </button>
        <Link to="/levels">Levels</Link>
      </div>
      {lastCommand && lastCommand.outcome_tag === "refused" && (
        <p className="refused-msg">
          Refused: {lastCommand.outcome_code ?? "unknown"}
        </p>
      )}
      <style>{`
        .publish {
          padding: 0;
          margin: 0;
          background: transparent;
          border: none;
        }
        .status {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 11px;
          margin-bottom: 8px;
        }
        .muted { color: var(--muted); }
        .refusal { color: var(--bad); }
        .map-block {
          font-size: 11px;
          color: var(--bad);
          margin: 0 0 8px;
          line-height: 1.35;
        }
        .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
        }
        .ghost { background: transparent; }
        .refused-msg { font-size: 11px; color: var(--bad); margin: 8px 0 0; }
        button:disabled { opacity: 0.45; cursor: not-allowed; }
      `}</style>
    </section>
  );
}
