/** Generate play-mode WAV stingers (16-bit mono 44.1kHz). Kenney-free placeholders. */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "public", "play");
mkdirSync(outDir, { recursive: true });

const SR = 44100;

function env(t, atk, dec, sus = 0.55, rel = 0.12) {
  if (t < atk) return t / atk;
  if (t < atk + dec) return 1 - (1 - sus) * ((t - atk) / dec);
  if (t < 1 - rel) return sus;
  return sus * (1 - (t - (1 - rel)) / rel);
}

function tone(freq, durationSec, opts = {}) {
  const { gain = 0.35, attack = 0.02, decay = 0.08, wave = "sine" } = opts;
  const n = Math.floor(durationSec * SR);
  const data = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const ph = (2 * Math.PI * freq * i) / SR;
    let s =
      wave === "square"
        ? Math.sign(Math.sin(ph)) * 0.55
        : wave === "saw"
          ? 2 * ((ph / (2 * Math.PI)) % 1) - 1
          : Math.sin(ph);
    data[i] = s * gain * env(t, attack / durationSec, decay / durationSec);
  }
  return data;
}

function mix(...parts) {
  const len = Math.max(...parts.map((p) => p.length));
  const out = new Float32Array(len);
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) out[i] += p[i];
  }
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const scale = peak > 0.98 ? 0.98 / peak : 1;
  for (let i = 0; i < out.length; i++) out[i] *= scale;
  return out;
}

function writeWav(name, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  writeFileSync(join(outDir, name), buf);
}

// Count-in: rising ticks
writeWav("countdown-3.wav", tone(392, 0.14, { wave: "square", gain: 0.28 }));
writeWav("countdown-2.wav", tone(523.25, 0.14, { wave: "square", gain: 0.3 }));
writeWav("countdown-1.wav", tone(659.25, 0.16, { wave: "square", gain: 0.32 }));
writeWav(
  "go-horn.wav",
  mix(
    tone(523.25, 0.55, { gain: 0.22 }),
    tone(783.99, 0.55, { gain: 0.18 }),
    tone(1046.5, 0.35, { gain: 0.12, wave: "saw" }),
  ),
);
writeWav(
  "run-fail.wav",
  mix(
    tone(220, 0.45, { gain: 0.35, wave: "saw" }),
    tone(185, 0.55, { gain: 0.28, attack: 0.05 }),
  ),
);
writeWav(
  "run-win.wav",
  mix(
    tone(523.25, 0.22, { gain: 0.26 }),
    tone(659.25, 0.22, { gain: 0.24 }),
    tone(783.99, 0.35, { gain: 0.28 }),
  ),
);
writeWav(
  "note-miss.wav",
  mix(
    tone(165, 0.2, { gain: 0.32, wave: "saw" }),
    tone(138, 0.26, { gain: 0.28, attack: 0.02 }),
  ),
);

// Legacy alias
writeWav("countdown-beep.wav", tone(440, 0.12, { wave: "square", gain: 0.3 }));

console.log("Wrote play SFX to", outDir);