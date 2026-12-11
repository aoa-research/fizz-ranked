/** F / J hit-click prefs in the play modal (persisted with project metro). */
import { memo } from "react";
import { preloadMetroClickSamples } from "../../session/metroClickSounds";
import {
  METRO_CLICK_SOUNDS,
  projectMetronomeStore,
  resolvedPlayKeyPrefs,
  useProjectMetronome,
  type MetroClickSoundId,
  type PlayKeyId,
} from "../../session/projectMetronomeStore";
import { playPlayGhostClick, playPlayKeyClick } from "./playKeyClicks";
import { useMakerDraft } from "../makerDraftStore";

function PreviewBtn({
  testId,
  onPreview,
}: {
  testId: string;
  onPreview: () => void;
}) {
  return (
    <button
      type="button"
      className="np-key-preview"
      data-testid={testId}
      title="Preview click"
      tabIndex={-1}
      onClick={(e) => {
        e.preventDefault();
        preloadMetroClickSamples();
        onPreview();
      }}
    >
      ▶
    </button>
  );
}

function KeyRow({
  keyId,
  label,
  trackIndex,
  trackId,
}: {
  keyId: PlayKeyId;
  label: string;
  trackIndex: number;
  trackId: string | undefined;
}) {
  const override = useProjectMetronome((s) => s.playKeys[keyId]);
  const resolved = resolvedPlayKeyPrefs(keyId, trackId);
  const inherits = override.clickSound == null && override.soundGain == null;

  return (
    <label className="np-key-row">
      <span className="np-key-label">
        {label}
        <span className="np-key-track-hint">
          {inherits ? ` · track ${trackIndex + 1} default` : ""}
        </span>
      </span>
      <div className="np-key-controls">
        <select
          className="np-key-select"
          data-testid={`notation-play-key-${keyId}-sound`}
          value={resolved.clickSound}
          aria-label={`${label} click sound`}
          onChange={(e) => {
            const clickSound = e.target.value as MetroClickSoundId;
            projectMetronomeStore.setPlayKeyPrefs(keyId, { clickSound });
            playPlayKeyClick(keyId, trackId);
          }}
        >
          {METRO_CLICK_SOUNDS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <PreviewBtn
          testId={`notation-play-key-${keyId}-preview`}
          onPreview={() => playPlayKeyClick(keyId, trackId)}
        />
        <input
          type="range"
          className="np-key-gain"
          min={0}
          max={1}
          step={0.05}
          data-testid={`notation-play-key-${keyId}-gain`}
          value={resolved.soundGain}
          aria-label={`${label} click gain`}
          onChange={(e) =>
            projectMetronomeStore.setPlayKeyPrefs(keyId, {
              soundGain: Number(e.target.value),
            })
          }
        />
      </div>
    </label>
  );
}

export const PlayKeyLaneSettings = memo(function PlayKeyLaneSettings({
  keysEditable = true,
}: {
  keysEditable?: boolean;
}) {
  const tracks = useMakerDraft((d) => d.tracks);
  const track0 = tracks[0]?.id;
  const track1 = tracks[1]?.id;
  const ghost = useProjectMetronome((s) => s.playKeys.ghost);

  return (
    <div className="np-key-prefs" data-testid="notation-play-key-prefs">
      {keysEditable ? (
        <>
      <KeyRow keyId="f" label="F" trackIndex={0} trackId={track0} />
      <KeyRow keyId="j" label="J" trackIndex={1} trackId={track1} />
      <label className="np-key-row">
        <span className="np-key-label">Empty tap</span>
        <div className="np-key-controls">
          <select
            className="np-key-select"
            data-testid="notation-play-ghost-sound"
            value={ghost.clickSound}
            aria-label="Empty tap click sound"
            onChange={(e) => {
              const clickSound = e.target.value as MetroClickSoundId;
              projectMetronomeStore.setPlayGhostPrefs({ clickSound });
              playPlayGhostClick();
            }}
          >
            {METRO_CLICK_SOUNDS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <PreviewBtn
            testId="notation-play-ghost-preview"
            onPreview={() => playPlayGhostClick()}
          />
          <input
            type="range"
            className="np-key-gain"
            min={0}
            max={1}
            step={0.05}
            data-testid="notation-play-ghost-gain"
            value={ghost.soundGain}
            aria-label="Empty tap gain"
            onChange={(e) =>
              projectMetronomeStore.setPlayGhostPrefs({
                soundGain: Number(e.target.value),
              })
            }
          />
        </div>
      </label>
        </>
      ) : (
        <p className="np-key-locked-hint">
          F / J click sounds — change before your next run (lobby).
        </p>
      )}
    </div>
  );
});