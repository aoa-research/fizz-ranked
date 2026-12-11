// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03,UL-16
/** Selection + measure + delivery/tuning (grouping lives in classical adapter). */
import { memo, useRef, useState } from "react";
import type { SnapshotEnvelope } from "../../adapter/types";
import { DeskModal } from "../../components/DeskModal";
import { useAuthorMedia } from "../../media/authorMediaStore";
import { useSessionStore } from "../../session/sessionStore";
import { useStudio } from "../../studio/StudioContext";
import {
  deskDelivery,
  deliveryEvidence,
  inspectorFocus,
} from "../deskSnapshot";
import { hasAuthorMedia } from "../hasMedia";
import {
  DEFAULT_GRID_BEATS,
  DEFAULT_GRID_DIVISION,
  DEFAULT_SUBDIVISION_SLOTS,
  GRID_BEAT_OPTIONS,
  MAX_TRACKS,
  allowedDivisionsForBeats,
  decodeGridBeatsDivision,
  isTailMeasure,
  makerDraftStore,
  measureDurationMs,
  measureLatticeSlots,
  selectedMeasure,
  selectedTrack,
  slotsFromBeatsDivision,
  useMakerDraft,
} from "../makerDraftStore";
import {
  importMidiAsNewTrack,
  reimportMidiOntoTrack,
} from "../midi/importMidiAsTrack";
import {
  midiMatchesComposition,
  parseMidiImport,
} from "../midi/parseMidiImport";
import { inferGroups } from "../tape/classicalConverter";

export const InspectorPanel = memo(function InspectorPanel({
  snapshot,
}: {
  snapshot: SnapshotEnvelope | undefined;
}) {
  useAuthorMedia((s) => s.video?.objectUrl ?? "");
  const comps = useAuthorMedia((s) => s.comps);
  const hasComposition = comps.length > 0;
  const mediaOk = hasAuthorMedia(snapshot);
  const { sendCommand } = useStudio();
  const draft = useMakerDraft((s) => s);
  const track = selectedTrack(draft);
  const m = selectedMeasure(draft);
  const measures = track?.measures ?? [];
  const tailMeasure = measures[measures.length - 1];
  const focus = mediaOk ? inspectorFocus(snapshot) : null;
  const focusedComp = useSessionStore((s) => s.focusedCompositionAltId);
  const focusedAlign = useSessionStore((s) => s.focusedAlignmentAltId);
  const focusedArr = useSessionStore((s) => s.focusedArrangementAltId);
  const evidence = mediaOk ? deliveryEvidence(snapshot) : null;
  const desk = mediaOk ? deskDelivery(snapshot) : null;
  const samples =
    (evidence?.samples as Record<string, unknown>[] | undefined) ?? [];
  const residualMs = Number(
    samples[0]?.residual_ms ?? draft.links[0]?.residualMs ?? 18,
  );
  const tunedResidual = Number(samples[1]?.residual_ms ?? 2);
  const [mode, setMode] = useState<"original" | "tuned">("original");
  const [subOpen, setSubOpen] = useState(false);
  const [editGridBeats, setEditGridBeats] = useState(DEFAULT_GRID_BEATS);
  const [editGridDivision, setEditGridDivision] = useState(
    DEFAULT_GRID_DIVISION,
  );
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackGridBeats, setTrackGridBeats] = useState(DEFAULT_GRID_BEATS);
  const [trackGridDivision, setTrackGridDivision] = useState(
    DEFAULT_GRID_DIVISION,
  );
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameLabel, setRenameLabel] = useState("Track 1");
  const [tailMeterOpen, setTailMeterOpen] = useState(false);
  const [tailNum, setTailNum] = useState(4);
  const [tailDen, setTailDen] = useState(4);
  const [midiBusy, setMidiBusy] = useState(false);
  const [midiNote, setMidiNote] = useState<string | null>(null);
  const [midiFileLabel, setMidiFileLabel] = useState<string | null>(null);
  const midiInput = useRef<HTMLInputElement>(null);
  const adapterGroups = inferGroups(m?.local_meter ?? draft.meterSeed);
  const compMeter = draft.meterSeed ?? { num: 4, den: 4 };
  const canAddTrack = draft.tracks.length < MAX_TRACKS;

  const runMidiFile = async (
    file: File | undefined,
    mode: "new" | "replace",
    latticeSlots: number = DEFAULT_SUBDIVISION_SLOTS,
  ) => {
    if (!file) return;
    setMidiBusy(true);
    setMidiNote(null);
    try {
      if (mode === "new" && !canAddTrack) {
        setMidiNote(`Max ${MAX_TRACKS} tracks — remove one before importing MIDI.`);
        return;
      }
      if (mode === "replace" && !track) {
        setMidiNote("No track selected to re-import onto.");
        return;
      }
      const buf = await file.arrayBuffer();
      const parsed = parseMidiImport(new Uint8Array(buf), draft.bpmSeed);
      const mismatch = midiMatchesComposition(parsed, {
        bpm: draft.bpmSeed,
        meter: compMeter,
      });
      if (mismatch) {
        setMidiNote(mismatch);
        return;
      }
      const slots = latticeSlots;
      const result =
        mode === "replace"
          ? reimportMidiOntoTrack(track!.id, parsed, slots)
          : importMidiAsNewTrack(parsed, slots);
      if ("error" in result) {
        setMidiNote(result.error);
        return;
      }
      setMidiFileLabel(file.name);
      const shape = decodeGridBeatsDivision(slots, draft.meterSeed.num);
      setMidiNote(
        mode === "replace"
          ? `Re-imported ${parsed.noteOnCount} onsets onto “${result.label}” (${shape.beats}×${shape.division} = ${slots}).`
          : `Imported ${parsed.noteOnCount} onsets as “${result.label}” (${shape.beats}×${shape.division} = ${slots}).`,
      );
      setTrackOpen(false);
    } catch (err) {
      setMidiNote(
        err instanceof Error ? err.message : "MIDI import failed",
      );
    } finally {
      setMidiBusy(false);
      if (midiInput.current) midiInput.current.value = "";
    }
  };

  return (
    <aside
      className="desk-inspector"
      data-region="desk-inspector"
      data-testid="desk-inspector"
      data-empty={mediaOk ? "0" : "1"}
    >
      <h2>Inspector</h2>
      <input
        ref={midiInput}
        type="file"
        accept=".mid,.midi,audio/midi"
        hidden
        data-midi-mode="new"
        data-midi-slots={String(DEFAULT_SUBDIVISION_SLOTS)}
        onChange={(e) => {
          const el = e.currentTarget;
          const mode =
            (el.dataset.midiMode as "new" | "replace") ?? "new";
          const slots = Number(el.dataset.midiSlots) || DEFAULT_SUBDIVISION_SLOTS;
          void runMidiFile(e.target.files?.[0], mode, slots);
        }}
      />
      {!mediaOk ? (
        <p className="empty" data-testid="inspector-empty">
          No selection. Attach video under Object tree → Media.
        </p>
      ) : !hasComposition ? (
        <p className="empty" data-testid="inspector-empty-no-comp">
          No composition — create one to edit tracks, measures, and markers.
        </p>
      ) : !track || !m ? (
        <section className="block edit" data-testid="insp-no-tracks">
          <h3>Tracks</h3>
          <p className="empty" data-testid="inspector-empty-no-track">
            No tracks yet. Add a track (beats × division) or import MIDI
            (default 4×32 = {DEFAULT_SUBDIVISION_SLOTS}).
          </p>
          <div className="track-tabs" role="tablist" aria-label="Tracks">
            <button
              type="button"
              className="add-track"
              data-testid="insp-add-track"
              disabled={!canAddTrack}
              onClick={() => {
                setTrackGridBeats(DEFAULT_GRID_BEATS);
                setTrackGridDivision(DEFAULT_GRID_DIVISION);
                setTrackOpen(true);
              }}
            >
              +
            </button>
          </div>
          <div className="midi-import" data-testid="insp-track-midi">
            <h4>Import MIDI as track</h4>
            <button
              type="button"
              data-testid="insp-import-midi"
              disabled={midiBusy || !canAddTrack}
              onClick={() => {
                if (midiInput.current) {
                  midiInput.current.dataset.midiMode = "new";
                  midiInput.current.dataset.midiSlots = String(
                    DEFAULT_SUBDIVISION_SLOTS,
                  );
                  midiInput.current.click();
                }
              }}
            >
              {midiBusy ? "Importing…" : "Import MIDI as track…"}
            </button>
            {midiNote ? (
              <p className="midi-note" data-testid="insp-midi-note">
                {midiNote}
              </p>
            ) : null}
          </div>
        </section>
      ) : (
        <>
          <p className="selected" data-testid="inspector-selected">
            Selected:{" "}
            <strong>
              {track.label} · {m.measure_id.toUpperCase()}
            </strong>
          </p>

          <section className="block edit" data-testid="insp-edit">
            <h3>Track</h3>

            <div className="track-tabs" role="tablist" aria-label="Tracks">
              {draft.tracks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={t.id === track.id}
                  data-active={t.id === track.id ? "1" : "0"}
                  data-testid={`insp-track-${t.id}`}
                  onClick={() => makerDraftStore.selectTrack(t.id)}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                className="add-track"
                data-testid="insp-add-track"
                disabled={!canAddTrack}
                title={
                  canAddTrack
                    ? "Add track"
                    : `Max ${MAX_TRACKS} tracks`
                }
                onClick={() => {
                  setTrackGridBeats(DEFAULT_GRID_BEATS);
                  setTrackGridDivision(DEFAULT_GRID_DIVISION);
                  setTrackOpen(true);
                }}
              >
                +
              </button>
            </div>

            <div
              className="track-btn-grid"
              data-testid="insp-composition-strip"
            >
              <button
                type="button"
                data-testid="insp-rename-track"
                onClick={() => {
                  setRenameLabel(track.label);
                  setRenameOpen(true);
                }}
              >
                Rename
              </button>
              <button
                type="button"
                data-testid="insp-steps-track"
                onClick={() => {
                  const slots = measureLatticeSlots(
                    m,
                    track.subdivisionSlots,
                  );
                  const shape = decodeGridBeatsDivision(
                    slots,
                    draft.meterSeed.num,
                  );
                  setEditGridBeats(shape.beats);
                  setEditGridDivision(shape.division);
                  setSubOpen(true);
                }}
              >
                Grid {measureLatticeSlots(m, track.subdivisionSlots)}
              </button>
              <button
                type="button"
                data-testid="draft-bpm-apply"
                onClick={() =>
                  sendCommand("ui-intent.author-measure", "measure-workbench", {
                    measure_id: m.measure_id,
                    track_id: track.id,
                    draft_bpm: draft.bpmSeed,
                    local_meter: m.local_meter,
                  })
                }
              >
                Apply
              </button>
              {tailMeasure ? (
                <button
                  type="button"
                  data-testid="edit-tail-meter"
                  onClick={() => {
                    setTailNum(tailMeasure.local_meter.num);
                    setTailDen(tailMeasure.local_meter.den);
                    setTailMeterOpen(true);
                  }}
                >
                  Tail meter
                </button>
              ) : null}
              <label className="track-grid-cell bpm-cell">
                <span>BPM</span>
                <input
                  type="number"
                  value={draft.bpmSeed}
                  data-testid="draft-bpm-input"
                  title="BPM is locked on the composition — set at create"
                  disabled
                  readOnly
                />
              </label>
              <div className="track-grid-cell meta">
                <span>Meter</span>
                <strong title="Locked on the composition">
                  {compMeter.num}/{compMeter.den}
                </strong>
              </div>
              <div className="track-grid-cell meta">
                <span>Duration</span>
                <strong>
                  {Math.round(measureDurationMs(m, draft.bpmSeed))}ms
                </strong>
              </div>
              <div className="track-grid-cell meta">
                <span>Groups</span>
                <strong>{adapterGroups.join("+")}</strong>
              </div>
            </div>

            <div className="midi-import" data-testid="insp-track-midi">
              <h4>MIDI</h4>
              <p className="midi-copy">
                File BPM + meter must match the composition ({draft.bpmSeed} BPM
                · {compMeter.num}/{compMeter.den}). Default lattice 4×32 ={" "}
                {DEFAULT_SUBDIVISION_SLOTS}. Use Re-import onto this track when
                pads look wrong after a grid change.
              </p>
              <div className="midi-actions">
                <button
                  type="button"
                  data-testid="insp-reimport-midi"
                  disabled={midiBusy || !track}
                  title="Replace markers + pads on the selected track"
                  onClick={() => {
                    if (midiInput.current) {
                      midiInput.current.dataset.midiMode = "replace";
                      midiInput.current.dataset.midiSlots = String(
                        DEFAULT_SUBDIVISION_SLOTS,
                      );
                      midiInput.current.click();
                    }
                  }}
                >
                  {midiBusy ? "Importing…" : `Re-import onto ${track?.label ?? "track"}…`}
                </button>
                <button
                  type="button"
                  data-testid="insp-import-midi"
                  disabled={midiBusy || !canAddTrack}
                  onClick={() => {
                    if (midiInput.current) {
                      midiInput.current.dataset.midiMode = "new";
                      midiInput.current.dataset.midiSlots = String(
                        DEFAULT_SUBDIVISION_SLOTS,
                      );
                      midiInput.current.click();
                    }
                  }}
                >
                  {midiBusy ? "Importing…" : "Import as new track…"}
                </button>
              </div>
              {midiFileLabel ? (
                <p className="midi-file" data-testid="insp-midi-file">
                  {midiFileLabel}
                </p>
              ) : null}
              {midiNote ? (
                <p className="midi-note" data-testid="insp-midi-note">
                  {midiNote}
                </p>
              ) : null}
            </div>
          </section>

          <section className="block" data-testid="insp-delivery">
            <h3>Delivery / tuning</h3>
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
            </div>
            <p className="stat">
              correction max 1.8% · residual {residualMs}ms → {tunedResidual}ms
            </p>
            <div className="segments" aria-hidden>
              <span>source</span>
              <span className={mode === "tuned" ? "hot" : ""}>faster</span>
              <span className={mode === "tuned" ? "hot" : ""}>slower</span>
              <span>source</span>
            </div>
            <p className="stat muted-hint">
              Measure loop lives in the markers modal for this track measure.
            </p>
            <p className="stat">
              {desk
                ? String(desk.sample_count ?? samples.length)
                : samples.length}{" "}
              samples ·{" "}
              {desk
                ? String(desk.disposition ?? "disposable")
                : "disposable"}
            </p>
          </section>

          <section className="block">
            <h3>Focus</h3>
            <dl>
              <div className="field" data-field="composition">
                <dt>composition</dt>
                <dd>{String(focusedComp ?? focus?.composition_alt_id ?? "—")}</dd>
              </div>
              <div className="field" data-field="alignment">
                <dt>alignment</dt>
                <dd>{String(focusedAlign ?? focus?.alignment_alt_id ?? "—")}</dd>
              </div>
              <div className="field" data-field="arrangement">
                <dt>arrangement</dt>
                <dd>{String(focusedArr ?? focus?.arrangement_alt_id ?? "—")}</dd>
              </div>
            </dl>
          </section>
        </>
      )}

      <DeskModal
        open={trackOpen}
        title="Add track"
        onClose={() => setTrackOpen(false)}
        testId="insp-add-track-modal"
      >
        <p className="dm-hint">
          Adds Track {draft.tracks.length + 1} (max {MAX_TRACKS}). Grid = beats ×
          division (default {DEFAULT_GRID_BEATS}×{DEFAULT_GRID_DIVISION} ={" "}
          {DEFAULT_SUBDIVISION_SLOTS}).
        </p>
        <div className="dm-meter-row">
          <label className="dm-field">
            <span>Beats</span>
            <select
              value={trackGridBeats}
              onChange={(e) => {
                const beats = Number(e.target.value) || DEFAULT_GRID_BEATS;
                setTrackGridBeats(beats);
                const allowed = allowedDivisionsForBeats(beats);
                if (!allowed.includes(trackGridDivision)) {
                  setTrackGridDivision(allowed[allowed.length - 1]!);
                }
              }}
              data-testid="board-track-grid-beats"
            >
              {GRID_BEAT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="dm-field">
            <span>Division</span>
            <select
              value={trackGridDivision}
              onChange={(e) =>
                setTrackGridDivision(
                  Number(e.target.value) || DEFAULT_GRID_DIVISION,
                )
              }
              data-testid="board-track-grid-division"
            >
              {allowedDivisionsForBeats(trackGridBeats).map((n) => (
                <option key={n} value={n}>
                  ×{n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="dm-hint">
          {trackGridBeats}×{trackGridDivision} ={" "}
          {slotsFromBeatsDivision(trackGridBeats, trackGridDivision)} cols
        </p>
        <div className="dm-actions">
          <button type="button" onClick={() => setTrackOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="insp-add-track-midi"
            disabled={midiBusy || !canAddTrack}
            onClick={() => {
              if (midiInput.current) {
                midiInput.current.dataset.midiMode = "new";
                midiInput.current.dataset.midiSlots = String(
                  slotsFromBeatsDivision(trackGridBeats, trackGridDivision),
                );
                midiInput.current.click();
              }
            }}
          >
            {midiBusy ? "Importing…" : "Import MIDI…"}
          </button>
          <button
            type="button"
            data-testid="confirm-board-add-track"
            disabled={!canAddTrack}
            onClick={() => {
              const id = makerDraftStore.addTrack(
                undefined,
                slotsFromBeatsDivision(trackGridBeats, trackGridDivision),
              );
              if (!id) return;
              setTrackOpen(false);
            }}
          >
            Add
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={renameOpen}
        title="Rename track"
        onClose={() => setRenameOpen(false)}
        testId="insp-rename-track-modal"
      >
        <label className="dm-field">
          <span>Label</span>
          <input
            value={renameLabel}
            onChange={(e) => {
              const v = e.target.value;
              setRenameLabel(v);
              if (track) makerDraftStore.renameTrack(track.id, v);
            }}
            data-testid="insp-track-rename-input"
          />
        </label>
        <div className="dm-actions">
          <button
            type="button"
            data-testid="insp-track-rename-done"
            onClick={() => setRenameOpen(false)}
          >
            Done
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={tailMeterOpen}
        title={`Edit tail meter (${tailMeasure?.measure_id.toUpperCase() ?? "—"})`}
        onClose={() => setTailMeterOpen(false)}
        testId="edit-tail-meter-modal"
      >
        <p className="dm-hint">
          Only the latest measure may change meter so earlier beat positions stay
          valid.
        </p>
        <label className="dm-field">
          <span>Meter numerator</span>
          <input
            type="number"
            min={1}
            max={16}
            value={tailNum}
            onChange={(e) => setTailNum(Number(e.target.value) || 4)}
            data-testid="tail-meter-num"
          />
        </label>
        <label className="dm-field">
          <span>Meter denominator</span>
          <input
            type="number"
            min={1}
            max={16}
            value={tailDen}
            onChange={(e) => setTailDen(Number(e.target.value) || 4)}
            data-testid="tail-meter-den"
          />
        </label>
        <div className="dm-actions">
          <button type="button" onClick={() => setTailMeterOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="confirm-tail-meter"
            onClick={() => {
              if (
                tailMeasure &&
                isTailMeasure(measures, tailMeasure.measure_id)
              ) {
                makerDraftStore.setTailMeasureMeter(tailMeasure.measure_id, {
                  num: tailNum,
                  den: tailDen,
                });
              }
              setTailMeterOpen(false);
            }}
          >
            Apply
          </button>
        </div>
      </DeskModal>

      <DeskModal
        open={subOpen && track != null}
        title="Track grid (beats × division)"
        onClose={() => setSubOpen(false)}
        testId="insp-steps-modal"
      >
        {track ? (
          (() => {
            const gridLocked = makerDraftStore.trackGridFullyOccupied(track.id);
            return (
              <>
                {gridLocked ? (
                  <p className="dm-hint" data-testid="insp-grid-locked">
                    Every measure has markers or notes — grid is locked. Use
                    Re-import MIDI onto the track to rebuild pads on a new
                    lattice.
                  </p>
                ) : (
                  <p className="dm-hint">
                    Each measure has its own cols. Apply updates empty measures
                    only; measures with markers/notes keep their lattice.
                  </p>
                )}
                <div className="dm-meter-row">
                  <label className="dm-field">
                    <span>Beats</span>
                    <select
                      value={editGridBeats}
                      disabled={gridLocked}
                      onChange={(e) => {
                        const beats =
                          Number(e.target.value) || DEFAULT_GRID_BEATS;
                        setEditGridBeats(beats);
                        const allowed = allowedDivisionsForBeats(beats);
                        if (!allowed.includes(editGridDivision)) {
                          setEditGridDivision(allowed[allowed.length - 1]!);
                        }
                      }}
                      data-testid="insp-grid-beats"
                    >
                      {GRID_BEAT_OPTIONS.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="dm-field">
                    <span>Division</span>
                    <select
                      value={editGridDivision}
                      disabled={gridLocked}
                      onChange={(e) =>
                        setEditGridDivision(
                          Number(e.target.value) || DEFAULT_GRID_DIVISION,
                        )
                      }
                      data-testid="insp-grid-division"
                    >
                      {allowedDivisionsForBeats(editGridBeats).map((n) => (
                        <option key={n} value={n}>
                          ×{n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="dm-hint">
                  {editGridBeats}×{editGridDivision} ={" "}
                  {slotsFromBeatsDivision(editGridBeats, editGridDivision)} cols
                </p>
                <div className="dm-actions">
                  <button type="button" onClick={() => setSubOpen(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    data-testid="confirm-insp-grid"
                    disabled={gridLocked}
                    onClick={() => {
                      const ok = makerDraftStore.setGridBeatsDivision(
                        editGridBeats,
                        editGridDivision,
                      );
                      if (ok) setSubOpen(false);
                    }}
                  >
                    Apply
                  </button>
                </div>
              </>
            );
          })()
        ) : null}
      </DeskModal>

      <style>{`
        .desk-inspector {
          padding: 8px 10px;
          font-size: 11px;
          overflow: auto;
          height: 100%;
        }
        h2 {
          margin: 0 0 8px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        h3 {
          margin: 0 0 6px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        h4 {
          margin: 10px 0 4px;
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .midi-import {
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px solid var(--border);
        }
        .midi-copy {
          margin: 0 0 8px;
          color: var(--muted);
          line-height: 1.35;
          font-size: 10px;
        }
        .midi-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .midi-actions button {
          font-size: 11px;
          padding: 6px 10px;
          border: 1px solid var(--border);
          background: #12161c;
          color: var(--text);
          cursor: pointer;
        }
        .midi-actions button:hover:not(:disabled) {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .midi-actions button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .midi-file {
          margin: 6px 0 0;
          font-size: 10px;
          color: var(--text);
          word-break: break-word;
        }
        .midi-note {
          margin: 6px 0 0;
          font-size: 10px;
          color: var(--muted);
          line-height: 1.35;
        }
        .block {
          margin-bottom: 14px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border);
        }
        .track-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-bottom: 8px;
        }
        .track-tabs button,
        .track-btn-grid > button {
          font-size: 11px;
          padding: 8px 6px;
          border-radius: 0;
          border: 1px solid var(--border);
          background: #12161c;
          color: var(--text);
        }
        .track-tabs button {
          padding: 3px 8px;
        }
        .track-tabs button[data-active="1"] {
          color: var(--cyan);
          border-color: var(--cyan);
        }
        .track-tabs .add-track {
          color: var(--cyan);
        }
        .track-btn-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
        }
        .track-btn-grid > button:hover {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .track-grid-cell {
          display: flex;
          flex-direction: column;
          gap: 3px;
          justify-content: center;
          min-height: 40px;
          padding: 6px 8px;
          border: 1px solid var(--border);
          background: #0a0c10;
          box-sizing: border-box;
        }
        .track-grid-cell > span {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          color: var(--muted);
        }
        .track-grid-cell strong {
          font-size: 12px;
          font-weight: 600;
        }
        .track-grid-cell.bpm-cell input {
          width: 100%;
          box-sizing: border-box;
          background: #050607;
          border: 1px solid var(--border);
          color: var(--text);
          border-radius: 0;
          padding: 3px 5px;
          font-size: 12px;
        }
        .edit-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 10px;
        }
        .edit-cell {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin: 0;
          min-width: 0;
        }
        .edit-cell.span-2 {
          grid-column: 1 / -1;
        }
        .edit-cell > span {
          font-size: 10px;
          color: var(--muted);
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .edit-cell strong {
          font-size: 12px;
          font-weight: 600;
          color: var(--text);
        }
        .edit-cell input[type="number"],
        .edit-cell select {
          width: 100%;
          box-sizing: border-box;
          background: #0a0c10;
          border: 1px solid var(--border);
          color: var(--text);
          border-radius: 0;
          padding: 4px 6px;
          font-size: 12px;
        }
        .edit-cell input[type="range"] {
          width: 100%;
        }
        .empty {
          margin: 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.45;
          max-width: 28ch;
        }
        .selected { margin: 0 0 12px; color: var(--muted); }
        .selected strong { color: var(--text); }
        dl { margin: 0; }
        .field { margin-bottom: 8px; }
        dt {
          color: var(--muted);
          font-size: 10px;
          text-transform: lowercase;
        }
        dd { margin: 2px 0 0; font-size: 12px; }
        dd .hint {
          display: block;
          margin-top: 4px;
          font-size: 10px;
          color: var(--muted);
          max-width: 26ch;
          line-height: 1.35;
        }
        dd.muted { color: var(--muted); font-size: 11px; }
        dd input {
          width: 64px;
          background: #0a0c10;
          border: 1px solid var(--border);
          color: var(--text);
          border-radius: 0;
          padding: 3px 5px;
        }
        .modes {
          display: flex;
          gap: 10px;
          margin-bottom: 6px;
        }
        .radio {
          display: flex;
          gap: 4px;
          align-items: center;
        }
        .stat { font-size: 10px; color: var(--muted); margin: 0 0 6px; }
        .segments {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 3px;
          margin-bottom: 8px;
        }
        .segments span {
          padding: 6px 4px;
          text-align: center;
          border: 1px solid var(--border);
          background: #0a0c10;
          color: var(--muted);
          font-size: 9px;
        }
        .segments .hot {
          color: var(--cyan);
          border-color: var(--cyan);
        }
        button[data-active="1"] {
          color: var(--cyan);
          border-color: var(--cyan);
        }
      `}</style>
    </aside>
  );
});
