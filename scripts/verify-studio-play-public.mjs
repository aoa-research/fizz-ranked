#!/usr/bin/env node
/** Ensure play SFX + metro clicks shipped under apps/web/public/studio-play/ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const playRoot = path.join(root, "apps/web/public/studio-play");

const required = [
  "play/countdown-sequence.wav",
  "play/go-horn.wav",
  "play/run-fail-wrong.wav",
  "play/run-fail-suspense.wav",
  "play/run-win.wav",
  "play/note-miss.wav",
  "metro-clicks/key-press-1.mp3",
  "metro-clicks/ui-click-soft.wav",
  "metro-clicks/cursor-tap.wav",
];

let missing = 0;
for (const rel of required) {
  const p = path.join(playRoot, rel);
  if (!fs.existsSync(p)) {
    console.error(`Missing ${rel}`);
    missing++;
  }
}
if (missing > 0) {
  console.error(`studio-play assets: ${missing} missing — run pnpm web:build-level-play`);
  process.exit(1);
}

const forbidden = [
  path.join(playRoot, "media", "asu"),
  path.join(playRoot, "media", "asu", "cole-game-1-100bpm.mid"),
];
let leaked = 0;
for (const p of forbidden) {
  if (fs.existsSync(p)) {
    console.error(`Forbidden desk kit on web deploy: ${p}`);
    leaked++;
  }
}
if (leaked > 0) {
  console.error("Re-run pnpm web:build-level-play (copy step strips media/asu).");
  process.exit(1);
}

console.log(`studio-play assets ok (${required.length} checks, no desk IJ kit)`);