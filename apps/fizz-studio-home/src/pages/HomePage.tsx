// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-01
import { Link } from "react-router-dom";
import { LIFECYCLE_VERSION } from "../constants";

export function HomePage() {
  return (
    <div className="home-page" data-testid="fizzranked-home">
      <h1>FizzRanked Home</h1>
      <p className="lede">
        Ranked shell for Levels and Studio. Lifecycle {LIFECYCLE_VERSION}.
      </p>
      <div className="gates">
        <Link to="/levels" className="gate">
          Levels
          <span>Playable catalog</span>
        </Link>
        <Link to="/studio" className="gate">
          Studio
          <span>Projects · author desk</span>
        </Link>
      </div>
      <style>{`
        .home-page { padding: 28px 24px; max-width: 640px; }
        h1 { margin: 0 0 8px; font-size: 22px; }
        .lede { color: var(--muted); margin: 0 0 20px; }
        .gates { display: grid; gap: 10px; }
        .gate {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 14px 16px;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text);
          text-decoration: none;
          background: var(--panel);
        }
        .gate span { font-size: 12px; color: var(--muted); }
        .gate:hover { border-color: var(--cyan); }
      `}</style>
    </div>
  );
}
