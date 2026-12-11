"use client";

import { useEffect } from "react";
import type { WebLevelEntry } from "@/lib/levels/registry";
import {
  resolveLevelPlayerNameClient,
} from "@/lib/levelPlayerName";
import styles from "./level-host.module.css";

type Props = {
  entry: WebLevelEntry;
  embed?: boolean;
  /** Arcade initials — default dusty */
  playerName?: string;
  /** Incoming challenge (from share link) */
  challenge?: {
    from: string;
    tier: string;
    pts: string;
    pct?: string;
  };
};

function levelRunUrl(bundleBase: string, playerName: string): string {
  const q = new URLSearchParams({
    bundle: bundleBase,
    autoplay: "1",
    autostart: "0",
    user: playerName || "dusty",
  });
  const path = `/studio-play/level-run?${q.toString()}`;
  const origin = process.env.NEXT_PUBLIC_STUDIO_PLAY_ORIGIN?.replace(/\/$/, "");
  if (!origin) return path;
  if (origin.endsWith("/studio-play")) {
    return `${origin}/level-run?${q.toString()}`;
  }
  return `${origin}${path}`;
}

/** Full studio notation play (iframe), not the adhoc MIDI tape. */
export function LevelRuntime({
  entry,
  embed,
  playerName = "dusty",
  challenge,
}: Props) {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    resolveLevelPlayerNameClient({
      useri: q.get("useri"),
      user: q.get("user"),
      userid: q.get("userid"),
    });
  }, []);

  return (
    <div className={styles.host} data-embed={embed ? "1" : "0"}>
      {challenge ? (
        <p className={styles.challenge}>
          <strong>{challenge.from}</strong> dared you to beat their{" "}
          <strong>{challenge.tier}</strong> run
          {challenge.pct ? ` (${challenge.pct}%)` : ""} — {challenge.pts} pts
        </p>
      ) : null}
      <iframe
        title={entry.title}
        src={levelRunUrl(entry.bundleBase, playerName)}
        className={styles.frame}
        allow="autoplay; fullscreen"
      />
    </div>
  );
}