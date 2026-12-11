// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-03
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export function DeskModal({
  open,
  title,
  onClose,
  children,
  testId,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
  wide?: boolean;
}) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="desk-modal-backdrop"
      data-testid={testId ?? "desk-modal"}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={wide ? "desk-modal wide" : "desk-modal"}>
        <header className="dm-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="dm-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="dm-body">{children}</div>
      </div>
      <style>{`
        .desk-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 2147483600;
          background: rgba(0, 0, 0, 0.62);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .desk-modal {
          width: min(400px, 100%);
          max-height: min(84vh, 640px);
          overflow: auto;
          background: #0e1116;
          border: 1px solid var(--border);
          border-radius: 0;
          padding: 12px 14px 14px;
        }
        .desk-modal.wide {
          width: min(860px, 100%);
          max-height: min(90vh, 820px);
        }
        .dm-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          gap: 8px;
        }
        .dm-head h2 {
          margin: 0;
          font-size: 13px;
          font-weight: 600;
        }
        .dm-close {
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 0;
          font-size: 18px;
          line-height: 1;
        }
        .dm-body { font-size: 12px; }
        .dm-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 14px;
        }
        .dm-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .dm-list button {
          width: 100%;
          text-align: left;
          border-radius: 0;
          padding: 8px 10px;
        }
        .dm-list button[data-active="1"] {
          border-color: var(--cyan);
          color: var(--cyan);
        }
        .dm-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 12px;
        }
        .dm-field > span {
          font-size: 10px;
          text-transform: uppercase;
          color: var(--muted);
        }
        .dm-field input,
        .dm-field select {
          border: 1px solid var(--border);
          border-radius: 0;
          background: #0a0c10;
          color: var(--text);
          padding: 6px 8px;
          min-height: 28px;
        }
      `}</style>
    </div>,
    document.body,
  );
}
