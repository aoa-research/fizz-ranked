import Image from "next/image";
import Link from "next/link";

/** Note positions to the right of the hit line (approaching), width ~48ms visual. */
const TAPE_NOTES: { leftPx: number; widthPx: number }[] = [
  { leftPx: 168, widthPx: 28 },
  { leftPx: 228, widthPx: 32 },
  { leftPx: 296, widthPx: 26 },
  { leftPx: 352, widthPx: 30 },
  { leftPx: 418, widthPx: 24 },
  { leftPx: 472, widthPx: 28 },
];

/** Beat ticks in the empty region (100 BPM → 600ms; bar every 4 beats). */
const EMPTY_REGION_BEATS = Array.from({ length: 24 }, (_, i) => ({
  leftPct: 4 + i * 4,
  isBar: i % 4 === 0,
}));

export default function RuntimeHostPage() {
  return (
    <div className="runtime-shell">
      <header className="top-bar">
        <div className="top-bar__brand">
          <Image
            src="/brand/fr-solid.png"
            alt="FizzRanked"
            width={28}
            height={28}
            className="top-bar__logo"
            priority
          />
          <span className="top-bar__title">Level Runtime</span>
        </div>
        <div className="top-bar__meta">
          <span className="pill">ASU Alpha</span>
          <span className="pill pill--cyan">Placeholder</span>
          <span>ruleset fizz-judge-1</span>
        </div>
      </header>

      <div className="main-stage">
        <section className="video-panel" aria-label="Playback video">
          <span className="panel-label">playback video 105.38s</span>
          <div className="video-frame">
            <div className="video-frame__scanlines" aria-hidden />
            <div className="video-frame__placeholder">
              <span>No video file</span>
              <span className="video-frame__time">0:01.200 / 1:45.380</span>
            </div>
          </div>
          <div className="transport" aria-label="Transport (placeholder)">
            <div className="transport__buttons">
              <button type="button" className="transport__btn transport__btn--active">
                Play
              </button>
              <button type="button" className="transport__btn">
                Pause
              </button>
            </div>
            <div className="transport__seek">
              <div className="transport__seek-label">
                <span>Seek</span>
                <span>1.200s</span>
              </div>
              <div className="transport__seek-track" role="presentation">
                <div className="transport__seek-fill" />
                <div className="transport__seek-thumb" />
              </div>
            </div>
          </div>
        </section>

        <section className="tape-panel" aria-label="Note tape">
          <div className="tape-header">
            <span className="tape-header__title">Horizontal tape · lane 1</span>
            <span className="tape-header__tempo">100 BPM · 4/4</span>
          </div>
          <div className="tape-viewport">
            <div className="tape-grid" aria-hidden />
            <div className="tape-lane" />
            <div className="tape-hit-line" aria-hidden />
            {TAPE_NOTES.map((note, index) => (
              <div
                key={index}
                className="tape-note"
                style={{ left: note.leftPx, width: note.widthPx }}
                aria-hidden
              />
            ))}
            <div className="tape-empty-region">
              <p className="tape-empty-region__label">
                after 9.6s — empty tape, 100 BPM 4/4 continues
              </p>
              <div className="tape-beat-ticks" aria-hidden>
                {EMPTY_REGION_BEATS.map((tick, index) => (
                  <div
                    key={index}
                    className={
                      tick.isBar ? "tape-beat-tick tape-beat-tick--bar" : "tape-beat-tick"
                    }
                    style={{ left: `${tick.leftPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="bottom-bar">
        <div className="keyboard-hints" aria-label="Keyboard map">
          <span className="keyboard-hints__label">Keys</span>
          {(["D", "F", "J", "K", "L"] as const).map((key) => (
            <span
              key={key}
              className={`key-cap${key === "D" ? " key-cap--active" : ""}`}
            >
              {key}
            </span>
          ))}
        </div>
        <div className="judgement-legend" aria-label="Judgement windows">
          <span>
            <strong>perfect</strong> ≤ 50ms
          </span>
          <span>
            <strong>good</strong> ≤ 100ms
          </span>
          <span>
            <strong>hit</strong> ≤ 150ms
          </span>
          <span>
            <strong>miss</strong> after
          </span>
        </div>
      </div>

      <p className="debug-hud" aria-live="polite">
        level time <span>00:01.200</span> · offset <span>0</span>
      </p>

      <footer className="site-footer">
        <Link href="http://localhost:3003/c/asu-alpha/result">
          Submit run (placeholder)
        </Link>
      </footer>
    </div>
  );
}
