// UX: adhoc web level host — full notation play shell (no desk).
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  LevelHostChrome,
  levelCodeFromBundle,
} from "../export/levelHostChrome";
import { LevelHostTapePlay } from "../export/LevelHostTapePlay";
import { useLevelHostPlayKeyboard } from "../export/useLevelHostPlayKeyboard";
import { hydrateLevelBundle } from "../export/loadLevelBundle";
import { resolveLevelPlayerNameFromSearchParams } from "../export/levelPlayerNameCookie";
import { setLevelHostMode } from "../export/levelHostMode";
import { NotationPlayModal } from "../workbench/play/NotationPlayModal";
import { notationPlayStore } from "../workbench/play/notationPlayStore";
import { VideoCanvas } from "../workbench/video/VideoCanvas";
import {
  getDeskAuthorVideo,
  getDeskVideoFrame,
  triggerPlayRunRetry,
} from "../workbench/video/deskVideoFrameBridge";

function waitForDeskPlayFrame(): Promise<void> {
  return new Promise((resolve) => {
    const deadline = performance.now() + 12_000;
    const tick = () => {
      const frame = getDeskVideoFrame();
      const vid = getDeskAuthorVideo();
      if (frame && vid && vid.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        resolve();
        return;
      }
      if (performance.now() >= deadline) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function LevelRunPage() {
  useEffect(() => {
    setLevelHostMode(true);
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById("root");
    const prev = {
      html: html.style.height,
      body: body.style.height,
      root: root?.style.height ?? "",
      bodyMargin: body.style.margin,
    };
    html.style.height = "100%";
    body.style.height = "100%";
    body.style.margin = "0";
    if (root) root.style.height = "100%";
    return () => {
      setLevelHostMode(false);
      html.style.height = prev.html;
      body.style.height = prev.body;
      body.style.margin = prev.bodyMargin;
      if (root) root.style.height = prev.root;
    };
  }, []);

  const [params] = useSearchParams();
  const bundle = params.get("bundle") ?? "/levels/asu-girlfriend";
  const levelCode = levelCodeFromBundle(bundle);
  const username = resolveLevelPlayerNameFromSearchParams(params);
  const challengeFrom = params.get("from")?.trim();
  const challengePts = params.get("ch_pts")?.trim();
  const challengeTier = params.get("ch_tier")?.trim();
  const challengePct = params.get("ch_pct")?.trim();
  const autoplay = params.get("autoplay") !== "0";
  const autostart = params.get("autostart") === "1";
  const [err, setErr] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [frameReady, setFrameReady] = useState(false);

  useLevelHostPlayKeyboard(frameReady);

  useEffect(() => {
    let cancelled = false;
    setErr(null);
    setHydrated(false);
    setFrameReady(false);
    void hydrateLevelBundle(bundle)
      .then(() => {
        if (!cancelled) setHydrated(true);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : String(e));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [bundle]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    void waitForDeskPlayFrame().then(() => {
      if (!cancelled) setFrameReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  useEffect(() => {
    if (!frameReady) return;
    if (autoplay) notationPlayStore.openModal();
    if (autostart) {
      const t = window.setTimeout(() => triggerPlayRunRetry(), 600);
      return () => window.clearTimeout(t);
    }
  }, [frameReady, autoplay, autostart]);

  if (err) {
    return (
      <div className="level-run level-run--err">
        <p>{err}</p>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="level-run">
        <p className="level-run__load">Loading level…</p>
      </div>
    );
  }

  return (
    <div className="level-run" data-level-host="1">
      <div className="level-run__stage">
        {challengeFrom && challengePts ? (
          <p className="level-run__challenge">
            <strong>{challengeFrom}</strong> wants you to beat their{" "}
            <strong>{challengeTier ?? "run"}</strong>
            {challengePct ? ` (${challengePct}%)` : ""} — {challengePts} pts
          </p>
        ) : null}
        <div className="level-run__frame">
          <VideoCanvas snapshot={undefined} />
          <LevelHostTapePlay frameReady={frameReady} />
        </div>
        {frameReady ? null : (
          <p className="level-run__load level-run__load--overlay">
            Preparing video…
          </p>
        )}
      </div>
      <LevelHostChrome
        levelCode={levelCode}
        username={username}
        frameReady={frameReady}
      />
      <NotationPlayModal />
      <style>{LEVEL_RUN_CSS}</style>
    </div>
  );
}

const LEVEL_RUN_CSS = `
        .level-run {
          height: 100%;
          min-height: 100dvh;
          width: 100%;
          display: flex;
          flex-direction: column;
          background: #07090d;
          color: #e8f0f2;
          overflow: hidden;
        }
        .level-run--err {
          padding: 1rem;
          color: #ffb380;
          overflow: auto;
        }
        .level-run__load {
          padding: 0.5rem 1rem;
          opacity: 0.7;
        }
        .level-run__load--overlay {
          text-align: center;
        }
        .level-run__stage {
          flex: 1 1 0;
          min-height: 0;
          width: 100%;
          display: flex;
          flex-direction: column;
          padding: 6px 6px 0;
          box-sizing: border-box;
          position: relative;
        }
        .level-run__challenge {
          margin: 0 4px 6px;
          padding: 8px 10px;
          font-size: 12px;
          line-height: 1.35;
          border-radius: 8px;
          color: rgba(232, 240, 242, 0.9);
          background: linear-gradient(
            90deg,
            rgba(73, 238, 252, 0.14),
            rgba(6, 8, 12, 0.6)
          );
          border: 1px solid rgba(73, 238, 252, 0.22);
        }
        .level-run__challenge strong {
          color: #49eefc;
        }
        .level-run__frame {
          flex: 1 1 0;
          min-height: 160px;
          width: 100%;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }
        .level-run[data-level-host="1"] .level-run__frame .desk-video {
          flex: 1 1 0;
          min-height: 0;
          height: 100%;
          padding: 0;
          display: flex;
          flex-direction: column;
        }
        .level-run[data-level-host="1"] .level-run__frame .frame-host {
          flex: 1 1 0;
          min-height: 120px;
          height: 100%;
          width: 100%;
          display: grid;
          place-items: center;
          container-type: size;
          container-name: video-frame;
        }
        .level-run[data-level-host="1"] .level-run__frame .frame-16x9 {
          position: relative;
          aspect-ratio: 16 / 9;
          width: min(100cqw, calc(100cqh * 16 / 9));
          height: min(100cqh, calc(100cqw * 9 / 16));
          max-width: 100%;
          max-height: 100%;
        }
        .level-run[data-level-host="1"] .level-run__frame .frame-bar,
        .level-run[data-level-host="1"] .level-run__frame .badge,
        .level-run[data-level-host="1"] .level-run__frame .caption {
          display: none;
        }
`;