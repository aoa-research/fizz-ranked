#!/usr/bin/env node
/**
 * Vercel / release prep: play shell + SFX into public, optional level publish.
 *
 * Env (optional):
 *   FIZZ_LEVEL_FIZZPROJ  — Studio export with view.studioHome
 *   FIZZ_LEVEL_VIDEO     — MP4/MOV for the level
 *   FIZZ_LEVEL_CODE      — default asu-girlfriend
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(cmd, args, label) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (r.status !== 0) {
    console.error(`FAIL: ${label}`);
    process.exit(r.status ?? 1);
  }
}

run("pnpm", ["web:build-level-play"], "build studio-play shell");
run("node", ["scripts/verify-studio-play-public.mjs"], "verify play assets");

const fizzproj = process.env.FIZZ_LEVEL_FIZZPROJ;
const video = process.env.FIZZ_LEVEL_VIDEO;
const code = process.env.FIZZ_LEVEL_CODE || "asu-girlfriend";

if (fizzproj && video) {
  const fp = path.resolve(fizzproj);
  const vp = path.resolve(video);
  if (!fs.existsSync(fp) || !fs.existsSync(vp)) {
    console.error("FIZZ_LEVEL_FIZZPROJ or FIZZ_LEVEL_VIDEO path missing");
    process.exit(1);
  }
  run(
    "node",
    ["scripts/publish-web-level.mjs", code, fp, vp],
    "publish level bundle",
  );
} else {
  const fixture = path.join(
    root,
    "fixtures/web-levels/asu-alpha/project.fizzproj",
  );
  if (fs.existsSync(fixture)) {
    const doc = JSON.parse(fs.readFileSync(fixture, "utf8"));
    if (doc.view?.studioHome?.makerDraft) {
      run("node", ["scripts/sync-web-level-demo.mjs"], "sync asu-alpha fixture");
    } else {
      console.warn(
        "fixtures/web-levels/asu-alpha/project.fizzproj has no studioHome — skip level sync",
      );
    }
  } else {
    console.warn(
      "No level publish inputs (set FIZZ_LEVEL_FIZZPROJ + FIZZ_LEVEL_VIDEO or commit fixture export)",
    );
  }
}

console.log("prepare-web-level-deploy: OK");