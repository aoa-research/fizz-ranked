/** Level host — arcade F / J click deck (tape metro-chip style). */
import { memo, useCallback, type CSSProperties } from "react";
import {
  playClickSound,
  preloadMetroClickSamples,
} from "../session/metroClickSounds";
import {
  METRO_CLICK_SOUNDS,
  projectMetronomeStore,
  resolvedPlayKeyPrefs,
  useResolvedPlayKeyPrefs,
  type MetroClickSoundId,
  type PlayKeyId,
} from "../session/projectMetronomeStore";
import { commitManualPlayKey } from "../workbench/play/playManualTap";
import { useMakerDraft } from "../workbench/makerDraftStore";

const KEY_STYLE: Record<
  PlayKeyId,
  { label: string; lane: string; accent: string; dim: string }
> = {
  f: {
    label: "F",
    lane: "Lane 1",
    accent: "#49eefc",
    dim: "rgba(73, 238, 252, 0.22)",
  },
  j: {
    label: "J",
    lane: "Lane 2",
    accent: "#e8c84a",
    dim: "rgba(232, 200, 74, 0.22)",
  },
};

const VOL_STEPS = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] as const;

function nearestVolIndex(gain: number): number {
  let best = 0;
  let d = Infinity;
  for (let i = 0; i < VOL_STEPS.length; i++) {
    const diff = Math.abs(VOL_STEPS[i]! - gain);
    if (diff < d) {
      d = diff;
      best = i;
    }
  }
  return best;
}

const SOUND_SHORT: Record<string, string> = {
  keyboard: "Keyboard",
  "cursor-tap": "Cursor",
  select: "Select",
  "soft-ui": "Soft UI",
  mouse: "Mouse",
  typing: "Typing",
  "soft-tap": "Soft tap",
  "short-click": "Short",
  "asmr-key": "ASMR",
  check: "Check",
};

function soundTileLabel(id: string, label: string): string {
  return SOUND_SHORT[id] ?? label;
}

const KeyColumn = memo(function KeyColumn({
  keyId,
  trackId,
}: {
  keyId: PlayKeyId;
  trackId: string | undefined;
}) {
  const style = KEY_STYLE[keyId];
  const prefs = useResolvedPlayKeyPrefs(keyId, trackId);
  const volIdx = nearestVolIndex(prefs.soundGain);
  const colStyle = {
    ["--lpk-accent"]: style.accent,
    ["--lpk-dim"]: style.dim,
  } as CSSProperties;

  const onCapPress = useCallback(() => {
    void preloadMetroClickSamples();
    commitManualPlayKey(keyId, trackId);
  }, [keyId, trackId]);

  const previewSound = useCallback(
    (clickSound?: MetroClickSoundId, soundGain?: number) => {
      void preloadMetroClickSamples();
      const patch: { clickSound?: MetroClickSoundId; soundGain?: number } = {};
      if (clickSound) patch.clickSound = clickSound;
      if (soundGain != null) patch.soundGain = soundGain;
      if (Object.keys(patch).length) {
        projectMetronomeStore.setPlayKeyPrefs(keyId, patch);
      }
      const next = resolvedPlayKeyPrefs(keyId, trackId);
      playClickSound(clickSound ?? next.clickSound, {
        gain: soundGain ?? next.soundGain,
        route: "click",
      });
    },
    [keyId, trackId],
  );

  return (
    <section className="lpk-col" data-key={keyId} style={colStyle}>
      <button
        type="button"
        className="lpk-cap"
        data-testid={`level-play-key-${keyId}-cap`}
        onClick={onCapPress}
        title={`Tap ${style.label}`}
      >
        <kbd>{style.label}</kbd>
        <span className="lpk-lane">{style.lane}</span>
      </button>

      <div className="lpk-sounds" role="group" aria-label={`${style.label} sounds`}>
        {METRO_CLICK_SOUNDS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="lpk-chip"
            data-active={prefs.clickSound === s.id ? "1" : "0"}
            aria-pressed={prefs.clickSound === s.id}
            data-testid={`level-play-key-${keyId}-sound-${s.id}`}
            onClick={() => previewSound(s.id as MetroClickSoundId)}
          >
            {soundTileLabel(s.id, s.label)}
          </button>
        ))}
      </div>

      <div className="lpk-vol-row" role="group" aria-label={`${style.label} volume`}>
        {VOL_STEPS.map((step, i) => (
          <button
            key={step}
            type="button"
            className="lpk-vol-chip"
            data-on={volIdx === i ? "1" : "0"}
            aria-pressed={volIdx === i}
            data-testid={`level-play-key-${keyId}-vol-${step}`}
            title={`Volume ${Math.round(step * 100)}%`}
            onClick={() => previewSound(prefs.clickSound, step)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </section>
  );
});

export const LevelPlayKeyDeck = memo(function LevelPlayKeyDeck() {
  const tracks = useMakerDraft((d) => d.tracks);
  return (
    <div className="lpk-deck" data-testid="level-play-key-deck">
      <KeyColumn keyId="f" trackId={tracks[0]?.id} />
      <KeyColumn keyId="j" trackId={tracks[1]?.id} />
      <style>{DECK_CSS}</style>
    </div>
  );
});

const DECK_CSS = `
  /* Typography follows .level-tv__settings-body (container level-clicks). */
  .lpk-deck {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    width: 100%;
    min-width: 0;
    font-size: 1em;
    line-height: 1.25;
  }
  .lpk-col {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    padding: 0.5rem;
    border: 1px solid var(--lpk-dim);
    border-radius: 0;
    background: #0a0c10;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
  }
  .lpk-cap {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    padding: 0.35rem 0.45rem;
    border: 2px solid var(--lpk-accent);
    border-radius: 0;
    background: rgba(0, 0, 0, 0.55);
    cursor: pointer;
    box-shadow: 0 0 14px var(--lpk-dim);
  }
  .lpk-cap:active {
    transform: translateY(1px);
  }
  .lpk-cap kbd {
    display: grid;
    place-items: center;
    min-width: 2rem;
    height: 2rem;
    font-size: 1.05em;
    font-weight: 800;
    font-family: inherit;
    border-radius: 0;
    background: var(--lpk-accent);
    color: #0a0c10;
  }
  .lpk-lane {
    font-size: 0.8em;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lpk-accent);
  }
  .lpk-sounds {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.3rem;
  }
  .lpk-chip {
    min-width: 0;
    min-height: 2.15em;
    padding: 0.35em 0.25em;
    font-size: 0.88em;
    line-height: 1.15;
    font-weight: 600;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 0;
    background: #12161c;
    color: rgba(232, 240, 242, 0.85);
    cursor: pointer;
  }
  .lpk-chip[data-active="1"] {
    color: var(--lpk-accent);
    border-color: var(--lpk-accent);
    background: rgba(0, 0, 0, 0.65);
    box-shadow: 0 0 10px var(--lpk-dim);
  }
  .lpk-vol-row {
    display: flex;
    gap: 0.25rem;
    width: 100%;
  }
  .lpk-vol-chip {
    flex: 1;
    min-height: 1.85em;
    padding: 0.3em 0;
    font-size: 0.9em;
    font-weight: 800;
    font-family: inherit;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 0;
    background: #0a0c10;
    color: rgba(255, 255, 255, 0.55);
    cursor: pointer;
  }
  .lpk-vol-chip[data-on="1"] {
    color: #0a0c10;
    background: var(--lpk-accent);
    border-color: var(--lpk-accent);
    box-shadow: 0 0 8px var(--lpk-dim);
  }
`;