import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  displayKeyForLane,
  formatKeyLabel,
  setLaneKeyBinding,
} from "./levelLaneKeyBindings";

type Props = {
  lane: 0 | 1;
  onClose: () => void;
};

export function LevelLaneKeyBindModal({ lane, onClose }: Props) {
  const [listening, setListening] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const current = displayKeyForLane(lane);

  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.repeat) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length !== 1 && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      setPicked(e.key);
      setListening(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listening, onClose]);

  const onConfirm = useCallback(() => {
    if (picked != null) setLaneKeyBinding(lane, picked);
    onClose();
  }, [lane, onClose, picked]);

  const body = (
    <div
      className="level-lane-key-bind-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-lane-key-bind-title"
      onClick={onClose}
    >
      <div
        className="level-lane-key-bind-card"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="level-lane-key-bind-title" className="level-lane-key-bind-title">
          Lane {lane + 1} key
        </h2>
        <p className="level-lane-key-bind-sub">
          Current: <strong>{current}</strong>
        </p>
        {listening ? (
          <p className="level-lane-key-bind-hint">Press a key…</p>
        ) : picked ? (
          <p className="level-lane-key-bind-picked">
            Selected: <strong>{formatKeyLabel(picked)}</strong>
          </p>
        ) : null}
        <div className="level-lane-key-bind-actions">
          {!listening && picked ? (
            <button type="button" className="level-lane-key-bind-confirm" onClick={onConfirm}>
              Confirm
            </button>
          ) : null}
          <button
            type="button"
            className="level-lane-key-bind-cancel"
            onClick={() => {
              if (!listening && picked) {
                setPicked(null);
                setListening(true);
                return;
              }
              onClose();
            }}
          >
            {!listening && picked ? "Listen again" : "Cancel"}
          </button>
        </div>
      </div>
      <style>{MODAL_CSS}</style>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(body, document.body);
}

const MODAL_CSS = `
  .level-lane-key-bind-backdrop {
    position: fixed;
    inset: 0;
    z-index: 12000;
    background: rgba(4, 6, 10, 0.72);
    display: grid;
    place-items: center;
    padding: 1rem;
  }
  .level-lane-key-bind-card {
    width: min(22rem, 100%);
    padding: 1rem 1.1rem 1.05rem;
    border-radius: 10px;
    border: 1px solid rgba(73, 238, 252, 0.35);
    background: #0c1018;
    color: #e8f0f2;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
  }
  .level-lane-key-bind-title {
    margin: 0 0 0.35rem;
    font-size: 1.05rem;
    font-weight: 700;
  }
  .level-lane-key-bind-sub,
  .level-lane-key-bind-hint,
  .level-lane-key-bind-picked {
    margin: 0.4rem 0 0;
    font-size: 0.92rem;
    opacity: 0.9;
  }
  .level-lane-key-bind-hint {
    color: #49eefc;
    font-weight: 600;
  }
  .level-lane-key-bind-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
    justify-content: flex-end;
  }
  .level-lane-key-bind-confirm {
    border: 1px solid rgba(73, 238, 252, 0.5);
    background: rgba(73, 238, 252, 0.15);
    color: #e8f0f2;
    font-weight: 700;
    padding: 0.45rem 0.85rem;
    cursor: pointer;
  }
  .level-lane-key-bind-cancel {
    border: 1px solid rgba(150, 162, 178, 0.35);
    background: transparent;
    color: rgba(232, 240, 242, 0.85);
    padding: 0.45rem 0.85rem;
    cursor: pointer;
  }
`;