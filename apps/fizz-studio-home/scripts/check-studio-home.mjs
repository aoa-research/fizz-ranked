#!/usr/bin/env node
/**
 * Compile + unit pipeline for studio-home — no browser required.
 *
 *   pnpm --filter @fizzranked/studio-home check
 *   node apps/fizz-studio-home/scripts/check-studio-home.mjs
 *
 * Steps: tsc --noEmit → vitest (focused) → vite build (optional --build)
 */
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const homeRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const wantBuild = process.argv.includes("--build");

function run(label, command, args) {
  console.log(`\n[check-studio-home] ${label}`);
  const r = spawnSync(command, args, {
    cwd: homeRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });
  if (r.status !== 0) {
    console.error(`[check-studio-home] FAIL — ${label} (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
  console.log(`[check-studio-home] ok — ${label}`);
}

run("tsc --noEmit", "pnpm", ["exec", "tsc", "--noEmit", "-p", "tsconfig.json"]);

run("vitest (midi + markers + desk smoke)", "pnpm", [
  "exec",
  "vitest",
  "run",
  "src/workbench/midi",
  "src/workbench/markers",
  "src/logging",
  "src/workbench/deskSpine.test.ts",
  "src/workbench/deskRegions.test.ts",
]);

if (wantBuild) {
  run("vite build", "pnpm", ["exec", "vite", "build"]);
}

console.log("\n[check-studio-home] PASS");
