#!/usr/bin/env node
/**
 * Demo sync for asu-girlfriend when a Studio export is checked in under fixtures/web-levels/.
 * Does not use IJ MIDI. Without project.fizzproj + studioHome, prints instructions and exits 1.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = "asu-girlfriend";
const exportPath = path.join(
  root,
  "fixtures/web-levels/asu-alpha/project.fizzproj",
);
const videoCandidates = [
  path.join(root, "fixtures/web-levels/asu-alpha/media/video.mp4"),
  path.join(root, "fixtures/web-levels/asu-alpha/media/video.mov"),
  path.join(root, "fixtures/web-levels/asu-alpha/media/video.webm"),
];

if (!fs.existsSync(exportPath)) {
  console.error(
    [
      "No Studio export at fixtures/web-levels/asu-alpha/project.fizzproj",
      "",
      "1. In studio-home desk: Publish → Export .fizzproj (tape + markers in view.studioHome).",
      "2. Add fixtures/web-levels/asu-alpha/media/video.mp4 (your export video — not desk ASU kit).",
      "3. Run:",
      "   node scripts/publish-web-level.mjs asu-alpha <export.fizzproj> <video.mp4>",
      "",
      "Or commit the export to fixtures/web-levels/asu-alpha/ and re-run pnpm web:sync-level-demo.",
    ].join("\n"),
  );
  process.exit(1);
}

const videoPath = videoCandidates.find((p) => fs.existsSync(p));
if (!videoPath) {
  console.error("No video found for asu-alpha sync (add fixtures/.../media/video.mp4).");
  process.exit(1);
}

const publish = path.join(root, "scripts/publish-web-level.mjs");
const r = spawnSync(
  process.execPath,
  [publish, code, exportPath, videoPath],
  { stdio: "inherit", cwd: root },
);
process.exit(r.status ?? 1);