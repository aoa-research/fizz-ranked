/** Tiny project metronome controls for the desk px timeline rail (first col). */
import { memo, useState, type ReactNode } from "react";
import { DeskModal } from "../components/DeskModal";
import { preloadMetroClickSamples } from "../session/metroClickSounds";
import {
  METRO_CLICK_SOUNDS,
  previewMetroClick,
  projectMetronomeStore,
  useProjectMetronome,
  useTrackClickPrefs,
  type MetroClickSoundId,
  type MetroClicksPerBeat,
} from "../session/projectMetronomeStore";
export type MetroRailChannel = "waveform" | "track";

function PreviewOnSelect({
  testId,
  trackId,
  children,
}: {
  testId: string;
  /** When set, preview uses that track's note + gain. */
  trackId?: string;
  children: ReactNode;
}) {
  return (
    <div className="metro-select-wrap">
      {children}
      <button
        type="button"
        className="metro-select-preview"
        data-testid={testId}
        title="Preview click"
        tabIndex={-1}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          preloadMetroClickSamples();
          void previewMetroClick(true, trackId);
        }}
      >
        ▶
      </button>
    </div>
  );
}

function TrackClickSettingsBody({
  testIdPrefix,
  trackId,
}: {
  testIdPrefix: string;
  trackId: string;
}) {
  const prefs = useTrackClickPrefs(trackId);

  return (
    <div
      className="metro-gear-body"
      data-testid={`${testIdPrefix}-metro-gear-panel`}
    >
      <label className="metro-gear-row">
        <span>Marker clicks</span>
        <button
          type="button"
          className="metro-chip"
          data-testid={`${testIdPrefix}-project-metro-enabled`}
          data-on={prefs.enabled ? "1" : "0"}
          title="Track marker clicks (fire on each marker ms)"
          onClick={() => {
            const enabled = !prefs.enabled;
            projectMetronomeStore.setTrackPrefs(trackId, { enabled });
            if (enabled) preloadMetroClickSamples();
          }}
        >
          {prefs.enabled ? "On" : "Off"}
        </button>
      </label>
      <label className="metro-gear-row">
        <span>Note</span>
        <PreviewOnSelect
          testId={`${testIdPrefix}-project-metro-preview`}
          trackId={trackId}
        >
          <select
            className="metro-mini"
            data-testid={`${testIdPrefix}-metro-click-sound`}
            value={prefs.clickSound}
            title="Click sound"
            aria-label="Click sound"
            onChange={(e) => {
              const clickSound = e.target.value as MetroClickSoundId;
              projectMetronomeStore.setTrackPrefs(trackId, { clickSound });
              void previewMetroClick(true, trackId);
            }}
          >
            {METRO_CLICK_SOUNDS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </PreviewOnSelect>
      </label>
      <label className="metro-gear-row">
        <span>Gain</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          data-testid={`${testIdPrefix}-metro-gain`}
          value={prefs.soundGain}
          onChange={(e) =>
            projectMetronomeStore.setTrackPrefs(trackId, {
              soundGain: Number(e.target.value),
            })
          }
        />
      </label>
      <style>{`
        .metro-gear-body {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .metro-gear-row {
          display: grid;
          grid-template-columns: 88px minmax(0, 1fr);
          align-items: center;
          gap: 8px;
          font-size: 11px;
          color: var(--muted);
        }
        .metro-gear-row .metro-select-wrap,
        .metro-gear-row .metro-mini,
        .metro-gear-row input[type="range"] {
          width: 100%;
        }
        .metro-gear-row .metro-chip {
          justify-self: start;
        }
      `}</style>
    </div>
  );
}

function GearIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      aria-hidden
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M6.5 1.2h3l.3 1.6a5.2 5.2 0 0 1 1.2.7l1.5-.6 1.5 2.6-1.2 1a5.4 5.4 0 0 1 0 1.4l1.2 1-1.5 2.6-1.5-.6a5.2 5.2 0 0 1-1.2.7l-.3 1.6h-3l-.3-1.6a5.2 5.2 0 0 1-1.2-.7l-1.5.6L1.8 9.7l1.2-1a5.4 5.4 0 0 1 0-1.4l-1.2-1L3.3 3.7l1.5.6a5.2 5.2 0 0 1 1.2-.7L6.5 1.2zm1.5 4.1a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z"
      />
    </svg>
  );
}

export const MetroRailControls = memo(function MetroRailControls({
  testIdPrefix = "insp",
  channel = "waveform",
  showDivision = false,
  inlineTitle,
  trackId,
}: {
  testIdPrefix?: string;
  /** Waveform and Track On/Off are independent channels. */
  channel?: MetroRailChannel;
  /** Waveform rail only — clicks per beat (x1…x4). */
  showDivision?: boolean;
  /** When set, title sits on the same row as On / gear (e.g. Track 1). */
  inlineTitle?: string;
  /** Required for channel="track" — prefs are per-track. */
  trackId?: string;
}) {
  const metro = useProjectMetronome((s) => s);
  const trackPrefs = useTrackClickPrefs(trackId ?? "");
  const channelOn =
    channel === "track" ? trackPrefs.enabled : metro.enabled;
  const [gearOpen, setGearOpen] = useState(false);

  if (channel === "track") {
    if (!trackId) return null;
    return (
      <div
        className="metro-rail"
        data-testid={`${testIdPrefix}-project-metronome`}
        data-metro-channel="track"
        data-track={trackId}
      >
        <div className="metro-rail-row">
          {inlineTitle ? (
            <span className="metro-inline-title" title={inlineTitle}>
              {inlineTitle}
            </span>
          ) : null}
          <button
            type="button"
            className="metro-gear"
            data-testid={`${testIdPrefix}-metro-gear`}
            data-open={gearOpen ? "1" : "0"}
            data-on={channelOn ? "1" : "0"}
            title="Track click settings"
            aria-label="Track click settings"
            aria-haspopup="dialog"
            aria-expanded={gearOpen}
            onClick={(e) => {
              e.stopPropagation();
              setGearOpen(true);
            }}
          >
            <GearIcon />
          </button>
        </div>
        <DeskModal
          open={gearOpen}
          title={inlineTitle ? `${inlineTitle} · clicks` : "Track clicks"}
          onClose={() => setGearOpen(false)}
          testId={`${testIdPrefix}-metro-gear-modal`}
        >
          <TrackClickSettingsBody
            testIdPrefix={testIdPrefix}
            trackId={trackId}
          />
        </DeskModal>
        <style>{railCss}</style>
      </div>
    );
  }

  return (
    <div
      className="metro-rail"
      data-testid={`${testIdPrefix}-project-metronome`}
      data-metro-channel="waveform"
    >
      <div className="metro-rail-row">
        {inlineTitle ? (
          <span className="metro-inline-title" title={inlineTitle}>
            {inlineTitle}
          </span>
        ) : null}
        <button
          type="button"
          className="metro-chip"
          data-testid={`${testIdPrefix}-project-metro-enabled`}
          data-on={channelOn ? "1" : "0"}
          title="Waveform metro on transport play (beat grid)"
          onClick={() => {
            const enabled = !metro.enabled;
            projectMetronomeStore.setState({ enabled });
            if (enabled) preloadMetroClickSamples();
          }}
        >
          {channelOn ? "On" : "Off"}
        </button>
      </div>
      <PreviewOnSelect testId={`${testIdPrefix}-project-metro-preview`}>
        <select
          className="metro-mini"
          data-testid={`${testIdPrefix}-metro-click-sound`}
          value={metro.clickSound}
          title="Click sound"
          aria-label="Click sound"
          onChange={(e) => {
            const clickSound = e.target.value as MetroClickSoundId;
            projectMetronomeStore.setState({ clickSound });
            void previewMetroClick(true);
          }}
        >
          {METRO_CLICK_SOUNDS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </PreviewOnSelect>
      {showDivision ? (
        <select
          className="metro-mini"
          data-testid={`${testIdPrefix}-metro-division`}
          value={metro.clicksPerBeat}
          title="Clicks per beat"
          aria-label="Clicks per beat"
          onChange={(e) =>
            projectMetronomeStore.setState({
              clicksPerBeat: Number(e.target.value) as MetroClicksPerBeat,
            })
          }
        >
          <option value={1}>x1</option>
          <option value={2}>x2</option>
          <option value={3}>x3</option>
          <option value={4}>x4</option>
        </select>
      ) : null}
      <label className="metro-gain" title="Click gain">
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          data-testid={`${testIdPrefix}-metro-gain`}
          value={metro.soundGain}
          onChange={(e) =>
            projectMetronomeStore.setState({
              soundGain: Number(e.target.value),
            })
          }
        />
      </label>
      <style>{railCss}</style>
    </div>
  );
});

const railCss = `
        .metro-rail {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: stretch;
          gap: 1px;
          width: 100%;
          min-width: 0;
          margin: 0;
          padding: 0 1px;
          box-sizing: border-box;
          position: relative;
        }
        .metro-rail[data-metro-channel="track"] {
          gap: 0;
          padding: 0 2px;
        }
        .metro-rail[data-metro-channel="waveform"] {
          gap: 1px;
        }
        .metro-rail-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: flex-start;
          gap: 3px;
          min-width: 0;
        }
        .metro-inline-title {
          flex: 1 1 auto;
          min-width: 0;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 0.02em;
          color: inherit;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .metro-chip {
          appearance: none;
          -webkit-appearance: none;
          flex: 0 0 auto;
          margin: 0;
          padding: 1px 5px;
          font-size: 9px;
          line-height: 1.2;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--muted);
          cursor: pointer;
        }
        .metro-chip[data-on="1"] {
          color: var(--cyan);
          border-color: #3a6a7a;
        }
        .metro-gear {
          appearance: none;
          -webkit-appearance: none;
          flex: 0 0 auto;
          width: 22px;
          height: 22px;
          margin: 0;
          padding: 0;
          display: inline-grid;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--muted);
          cursor: pointer;
        }
        .metro-gear[data-on="1"] {
          color: var(--cyan);
          border-color: #3a6a7a;
        }
        .metro-gear[data-open="1"] {
          color: var(--text);
          border-color: #6a7a8c;
        }
        .metro-select-wrap {
          position: relative;
          display: flex;
          align-items: center;
          gap: 2px;
          min-width: 0;
        }
        .metro-mini {
          flex: 1 1 auto;
          min-width: 0;
          max-width: 100%;
          margin: 0;
          padding: 1px 2px;
          font-size: 9px;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--text);
        }
        .metro-select-preview {
          appearance: none;
          -webkit-appearance: none;
          flex: 0 0 auto;
          width: 18px;
          height: 18px;
          margin: 0;
          padding: 0;
          font-size: 8px;
          line-height: 1;
          border: 1px solid var(--border);
          border-radius: 0;
          background: #12161c;
          color: var(--muted);
          cursor: pointer;
        }
        .metro-gain {
          display: flex;
          align-items: center;
          margin: 0;
          min-width: 0;
        }
        .metro-gain input[type="range"] {
          width: 100%;
          margin: 0;
          accent-color: var(--cyan);
        }
`;
