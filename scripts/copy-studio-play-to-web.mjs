#!/usr/bin/env node
/** Copy studio-home dist → apps/web/public/studio-play */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "apps/fizz-studio-home/dist");
const dest = path.join(root, "apps/web/public/studio-play");

if (!fs.existsSync(src)) {
  console.error("Missing apps/fizz-studio-home/dist — run studio-home build first");
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });

/** Desk ASU / IJ kit must never ship on Vercel level host (video + bundle only). */
const deskKit = path.join(dest, "media", "asu");
if (fs.existsSync(deskKit)) {
  fs.rmSync(deskKit, { recursive: true, force: true });
  console.log("Removed studio-play/media/asu (desk IJ kit — not for web levels)");
}

console.log(`Copied ${src} → ${dest}`);