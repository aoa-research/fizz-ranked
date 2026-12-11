import { memo, useEffect, useState } from "react";
import {
  playSyncDebugEnabled,
  playSyncMaxLeadMs,
  readPlaySyncSample,
  studioOutputLatencyMs,
  type PlaySyncSample,
} from "./playSyncDebug";
import { playInputDiagSnapshot } from "./playInputDiag";
import { useNotationPlay } from "./notationPlayStore";

export const PlaySyncDebugOverlay = memo(function PlaySyncDebugOverlay() {
  const open = useNotationPlay((s) => s.open);
  const [on, setOn] = useState(() => playSyncDebugEnabled());
  const [sample, setSample] = useState<PlaySyncSample | null>(null);
  const [peak, setPeak] = useState(0);

  useEffect(() => {
    setOn(playSyncDebugEnabled());
  }, [open]);

  useEffect(() => {
    if (!on || !open) return;
    let raf = 0;
    const tick = () => {
      const s = readPlaySyncSample();
      setSample(s);
      setPeak(playSyncMaxLeadMs());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, open]);

  if (!on || !open || !sample) return null;

  const lead = sample.leadMs;
  const inputDiag = playInputDiagSnapshot();
  const warn =
    Math.abs(lead) > 35 ||
    (sample.phase === "countdown" && lead < -1) ||
    (inputDiag != null && inputDiag.maxJudgeMs > 20);

  return (
    <div className="psd-root" data-warn={warn ? "1" : "0"}>
      <div className="psd-title">play sync</div>
      <div>
        phase <strong>{sample.phase}</strong>
        {sample.videoPaused ? " · video paused" : " · video playing"}
      </div>
      <div>
        tape {sample.tapeMs.toFixed(1)} ms · video {sample.videoMs.toFixed(1)} ms
      </div>
      <div>
        lead (tape−video){" "}
        <strong>
          {lead >= 0 ? "+" : ""}
          {lead.toFixed(1)} ms
        </strong>{" "}
        · peak +{peak.toFixed(1)} ms
      </div>
      <div>
        DAC +{studioOutputLatencyMs()} ms · judge last{" "}
        {inputDiag ? `${inputDiag.lastJudgeDeltaMs.toFixed(2)} ms` : "—"} (max{" "}
        {inputDiag ? inputDiag.maxJudgeMs.toFixed(1) : "—"})
      </div>
      <div className="psd-hint">
        Approach: video frozen at 0. Bridge: muted roll, tape tied to media. Playing:
        lead ≈0. enable with ?playSyncDebug=1
      </div>
      <style>{`
        .psd-root {
          position: absolute;
          left: 8px;
          bottom: 8px;
          z-index: 40;
          max-width: min(420px, 92%);
          padding: 8px 10px;
          font: 11px/1.35 ui-monospace, monospace;
          color: #e8f4f6;
          background: rgba(8, 12, 16, 0.88);
          border: 1px solid rgba(73, 238, 252, 0.35);
          border-radius: 6px;
          pointer-events: none;
          text-align: left;
        }
        .psd-root[data-warn="1"] {
          border-color: rgba(255, 180, 80, 0.75);
        }
        .psd-title {
          font-weight: 700;
          margin-bottom: 4px;
          color: #49eefc;
        }
        .psd-hint {
          margin-top: 6px;
          opacity: 0.78;
          font-size: 10px;
        }
      `}</style>
    </div>
  );
});