#!/usr/bin/env node
/** Fail CI/dev if a published level still ships desk ASU kit video. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertNotDeskKitVideo } from "./level-desk-kit-hashes.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const levelsRoot = path.join(root, "apps/web/public/levels");

if (!fs.existsSync(levelsRoot)) {
  console.log("verify-web-level-bundles: no public/levels (skip)");
  process.exit(0);
}

let failed = 0;
for (const code of fs.readdirSync(levelsRoot, { withFileTypes: true })) {
  if (!code.isDirectory()) continue;
  const manifestPath = path.join(levelsRoot, code.name, "manifest.json");
  if (!fs.existsSync(manifestPath)) continue;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const videoHash = manifest.sha256?.video;
  try {
    assertNotDeskKitVideo(videoHash, `level ${code.name}`);
  } catch (err) {
    console.error(err.message);
    failed++;
  }
}

if (failed > 0) {
  console.error(
    "Republish with: node scripts/publish-web-level.mjs <code> <export.fizzproj> <your-export-video>",
  );
  process.exit(1);
}

console.log("web level bundles: no desk ASU kit video");