#!/usr/bin/env node
/**
 * Publish a web level bundle: Studio Export .fizzproj (view.studioHome) + video only.
 *
 *   node scripts/publish-web-level.mjs <code> <project.fizzproj> <video.mp4|mov>
 *   node scripts/publish-web-level.mjs asu-alpha ./ASU-draft.fizzproj ./game.mp4
 *
 * Writes apps/web/public/levels/<code>/
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertNotDeskKitVideo } from "./level-desk-kit-hashes.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function videoDestName(srcPath) {
  const ext = path.extname(srcPath).toLowerCase();
  if (ext === ".mp4") return "video.mp4";
  if (ext === ".webm") return "video.webm";
  if (ext === ".mov") return "video.mov";
  return `video${ext || ".mp4"}`;
}

function assertStudioExport(doc, srcLabel) {
  const draft = doc.view?.studioHome?.makerDraft;
  if (!draft || !Array.isArray(draft.tracks)) {
    console.error(
      [
        `Refusing ${srcLabel}: missing view.studioHome.makerDraft.`,
        "Export from Studio desk: Publish → Export .fizzproj (tape + transient markers).",
        "The IJ workbench MIDI fixture is not used for web levels.",
      ].join("\n"),
    );
    process.exit(1);
  }
}

function publishLevel(code, fizzprojPath, videoPath, { title } = {}) {
  const outDir = path.join(root, "apps/web/public/levels", code);
  const outMedia = path.join(outDir, "media");
  fs.mkdirSync(outMedia, { recursive: true });

  const raw = JSON.parse(fs.readFileSync(fizzprojPath, "utf8"));
  assertStudioExport(raw, fizzprojPath);

  const videoName = videoDestName(videoPath);
  const videoOut = path.join(outMedia, videoName);
  fs.copyFileSync(videoPath, videoOut);

  const projectHash = sha256File(fizzprojPath);
  const videoHash = sha256File(videoOut);
  try {
    assertNotDeskKitVideo(videoHash, `publish ${code}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  delete raw.media?.midi;
  raw.media = raw.media ?? {};
  raw.media.video = {
    path: `media/${videoName}`,
    sha256: videoHash,
    size_bytes: fs.statSync(videoOut).size,
  };
  raw.view = raw.view ?? {};
  raw.view.layoutPreset = "play";
  raw.view.chips = {
    video: "linked",
    tempoSync: "exported",
  };
  delete raw.view.studioHomeNote;
  if (!raw.schema) raw.schema = "fizz-devstudio-project-2";

  fs.writeFileSync(
    path.join(outDir, "project.fizzproj"),
    `${JSON.stringify(raw, null, 2)}\n`,
  );

  const midiPath = path.join(outMedia, "chart.mid");
  if (fs.existsSync(midiPath)) fs.unlinkSync(midiPath);

  const manifest = {
    schema: "fizz-web-level-bundle-0",
    code,
    title: title ?? code,
    project: "project.fizzproj",
    sha256: { project: projectHash, video: videoHash },
  };
  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  console.log(`Published ${outDir}`);
  console.log(`  fizzproj: ${fizzprojPath}`);
  console.log(`  video: ${videoOut}`);
}

const [code, fizzprojArg, videoArg] = process.argv.slice(2);
if (!code || !fizzprojArg || !videoArg) {
  console.error(
    "Usage: node scripts/publish-web-level.mjs <code> <project.fizzproj> <video>",
  );
  process.exit(1);
}

const fizzprojPath = path.resolve(fizzprojArg);
const videoPath = path.resolve(videoArg);
if (!fs.existsSync(fizzprojPath)) {
  console.error(`Missing fizzproj: ${fizzprojPath}`);
  process.exit(1);
}
if (!fs.existsSync(videoPath)) {
  console.error(`Missing video: ${videoPath}`);
  process.exit(1);
}

const title =
  code === "asu-girlfriend"
    ? "ASU Girlfriend"
    : code === "asu-alpha"
      ? "ASU Girlfriend"
      : code.replace(/-/g, " ");
publishLevel(code, fizzprojPath, videoPath, { title });