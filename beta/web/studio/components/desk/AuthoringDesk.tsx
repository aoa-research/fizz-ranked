import type { CSSProperties } from "react";
import Image from "next/image";
import { PlaceholderPill } from "@/components/PlaceholderPill";
import {
  ASU_ALPHA,
  DESK_NOTES,
  SELECTED_NOTE,
} from "@/lib/asu-alpha";

const NOTE_HEIGHTS = ["72%", "55%", "68%", "80%", "48%", "62%", "70%", "52%"];

const RULER_BARS = [
  { bar: 1, beats: "1–4" },
  { bar: 2, beats: "1–4" },
  { bar: 3, beats: "1–4" },
  { bar: 4, beats: "1–4" },
  { bar: 5, beats: "1–4" },
  { bar: 6, beats: "1–4" },
  { bar: 7, beats: "1–4" },
  { bar: 8, beats: "1–4" },
];

export function AuthoringDesk() {
  const videoDuration = ASU_ALPHA.videoDurationSec.toFixed(2);
  const tapeEnd = ASU_ALPHA.midiTapeDurationSec;

  return (
    <div className="desk">
      <div className="desk-toolbar">
        <div className="desk-toolbar__segment">
          <Image
            src="/brand/fr-solid.png"
            alt=""
            width={28}
            height={28}
            className="studio-header__logo"
          />
          <span className="desk-toolbar__title">FR Studio</span>
        </div>
        <span className="desk-toolbar__divider" aria-hidden />
        <span className="desk-toolbar__project">{ASU_ALPHA.title}</span>
        <span className="desk-toolbar__draft">Draft {ASU_ALPHA.draftRevision}</span>
        <PlaceholderPill />
        <div className="desk-toolbar__actions">
          <button type="button" className="btn btn--ghost">
            Save
          </button>
          <button type="button" className="btn">
            Compile
          </button>
          <button type="button" className="btn btn--primary">
            Submit review
          </button>
        </div>
      </div>

      <div className="desk-grid">
        <section className="desk-panel desk-panel--video" aria-label="Source video">
          <div className="desk-panel__label">Source video</div>
          <div className="video-stage">
            <div className="video-frame">
              <div className="video-frame__gradient" />
              <span className="video-frame__timecode">00:00:18.42</span>
            </div>
            <div className="video-controls">
              <div className="video-controls__transport">
                <button type="button" className="video-controls__btn" aria-label="Play">
                  ▶
                </button>
                <button type="button" className="video-controls__btn" aria-label="Pause">
                  ❚❚
                </button>
                <div className="video-controls__seek" role="presentation">
                  <div className="video-controls__seek-fill" />
                </div>
              </div>
              <div className="video-controls__duration">
                Level duration · {videoDuration}s · portrait 480×854
              </div>
            </div>
          </div>
        </section>

        <section className="desk-panel desk-panel--timeline" aria-label="Musical timeline">
          <div className="desk-panel__label">Musical timeline</div>
          <div className="timeline-wrap">
            <div className="timeline-ruler" aria-hidden>
              {RULER_BARS.map(({ bar, beats }) => (
                <div key={bar} className="timeline-ruler__bar">
                  <span>Bar {bar}</span>
                  <span>{beats}</span>
                </div>
              ))}
            </div>
            <div className="timeline-lane">
              <div className="timeline-lane__notes">
                {DESK_NOTES.map((note, index) => (
                  <div
                    key={note.id}
                    className={`timeline-note${note.id === "n7" ? " is-selected" : ""}`}
                    style={
                      {
                        "--note-h": NOTE_HEIGHTS[index % NOTE_HEIGHTS.length],
                      } as CSSProperties
                    }
                    title={`${note.label} · bar ${note.bar} beat ${note.beat}`}
                  />
                ))}
              </div>
              <div className="timeline-empty">
                <p className="timeline-empty__label">
                  empty tape after {tapeEnd}s — meter continues
                </p>
              </div>
            </div>
            <div className="timeline-meta">
              <span>
                <strong>{ASU_ALPHA.bpm}</strong> BPM
              </span>
              <span>
                <strong>{ASU_ALPHA.timeSignature}</strong>
              </span>
              <span>
                <strong>{ASU_ALPHA.noteCount}</strong> notes mapped
              </span>
              <span>
                MIDI tape <strong>{tapeEnd}s</strong> · level{" "}
                <strong>{videoDuration}s</strong>
              </span>
            </div>
          </div>
        </section>

        <section className="desk-panel desk-panel--sources" aria-label="MIDI sources">
          <div className="desk-panel__label">MIDI sources</div>
          <ul className="midi-source-list">
            <li className="midi-source-item">
              <span className="midi-source-item__name">time</span>
              <span className="midi-source-item__meta">
                Format 0 · PPQ 480 · channel 0 · track 1
              </span>
            </li>
          </ul>
        </section>

        <section className="desk-panel desk-panel--inspector" aria-label="Note inspector">
          <div className="desk-panel__label">Inspector · selected note</div>
          <table className="inspector-table">
            <tbody>
              <tr>
                <th scope="row">Tick</th>
                <td>{SELECTED_NOTE.tick}</td>
              </tr>
              <tr>
                <th scope="row">Bar:beat</th>
                <td>{SELECTED_NOTE.barBeat}</td>
              </tr>
              <tr>
                <th scope="row">Pitch</th>
                <td>
                  {SELECTED_NOTE.pitch} / {SELECTED_NOTE.pitchName}
                </td>
              </tr>
              <tr>
                <th scope="row">Velocity</th>
                <td>{SELECTED_NOTE.velocity}</td>
              </tr>
              <tr>
                <th scope="row">MIDI time</th>
                <td>{SELECTED_NOTE.midiTimeSec.toFixed(2)}s</td>
              </tr>
              <tr>
                <th scope="row">Level time</th>
                <td>{SELECTED_NOTE.levelTimeSec.toFixed(2)}s</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <footer className="desk-footer">
        <div className="desk-footer__control">
          <label htmlFor="midi-offset">MIDI offset (ms)</label>
          <input
            id="midi-offset"
            type="number"
            defaultValue={ASU_ALPHA.midiOffsetMs}
            readOnly
          />
        </div>
        <div className="desk-footer__control">
          <label htmlFor="zoom">Zoom</label>
          <select id="zoom" defaultValue="100" disabled>
            <option value="50">50%</option>
            <option value="100">100%</option>
            <option value="150">150%</option>
          </select>
        </div>
        <div className="desk-footer__control">
          <label htmlFor="density">Density</label>
          <select id="density" defaultValue="comfortable" disabled>
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
          </select>
        </div>
        <div className="desk-footer__warnings">
          Warnings: <span>none</span>
        </div>
      </footer>
    </div>
  );
}
