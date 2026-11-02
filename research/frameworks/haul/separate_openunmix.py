"""Local Open-Unmix split. Layers stay simultaneous. No louder-stem rule."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from openunmix.predict import separate

ROOT = Path(__file__).resolve().parent
MIX = ROOT / "audio" / "mix-44100.wav"
OUT = ROOT / "stems"
SR = 44100
HOP = SR // 10  # 100 ms
TARGETS = ("vocals", "drums", "bass", "other")


def _to_stereo(array: np.ndarray) -> np.ndarray:
    audio = np.asarray(array, dtype=np.float32)
    if audio.ndim == 3:
        audio = audio[0]
    if audio.ndim == 1:
        audio = np.stack([audio, audio], axis=0)
    if audio.shape[0] > 8 and audio.shape[-1] <= 8:
        audio = audio.T
    return audio


def _mono(audio: np.ndarray) -> np.ndarray:
    return audio.mean(axis=0).astype(np.float32)


def _frame_rms(mono: np.ndarray) -> np.ndarray:
    n = int(np.ceil(len(mono) / HOP))
    padded = np.zeros(n * HOP, dtype=np.float32)
    padded[: len(mono)] = mono
    frames = padded.reshape(n, HOP)
    return np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)


def main() -> None:
    mix, rate = sf.read(MIX, dtype="float32", always_2d=True)
    if rate != SR:
        raise SystemExit(f"expected {SR}, got {rate}")
    mix_ch = np.ascontiguousarray(mix.T)
    audio = torch.from_numpy(mix_ch)
    estimates = separate(
        audio,
        rate=SR,
        model_str_or_path="umxl",
        targets=list(TARGETS),
        niter=1,
        residual=True,
        device="cpu",
    )
    OUT.mkdir(parents=True, exist_ok=True)
    stems: dict[str, np.ndarray] = {}
    for name, value in estimates.items():
        if torch.is_tensor(value):
            value = value.detach().cpu().numpy()
        audio_np = _to_stereo(value)
        stems[name] = _mono(audio_np)
        sf.write(OUT / f"{name}.wav", audio_np.T, SR)

    length = min(len(mix_ch[0]), *(len(x) for x in stems.values()))
    mix_m = _mono(mix_ch)[:length]
    total = np.zeros(length, dtype=np.float32)
    for name in TARGETS:
        total += stems[name][:length]
    accounted = mix_m - total
    sf.write(OUT / "residual.wav", accounted, SR)
    stems["residual"] = accounted

    names = [n for n in (*TARGETS, "residual") if n in stems]
    curves = {name: _frame_rms(stems[name][:length]) for name in names}
    n_frames = min(len(c) for c in curves.values())
    active = {}
    for name, curve in curves.items():
        curve = curve[:n_frames]
        gate = 0.1 * float(np.percentile(curve, 95))
        active[name] = curve > gate
    vocal = active.get("vocals")
    music_any = np.zeros(n_frames, dtype=bool)
    for name in ("drums", "bass", "other"):
        if name in active:
            music_any |= active[name]
    both = vocal & music_any if vocal is not None else np.zeros(n_frames, dtype=bool)
    triple = both & active["residual"] if "residual" in active else both
    mix_energy = float(np.mean(mix_m ** 2)) + 1e-12
    energy = {
        name: float(np.mean(stems[name][:length] ** 2) / mix_energy) for name in names
    }
    report = {
        "model": "openunmix-umxl",
        "device": "cpu",
        "license": "MIT code; umxl weights CC BY-NC-SA",
        "simultaneous": True,
        "louder_stem_rule": False,
        "note": "umxl has vocals, drums, bass, and other. It has no ambient class. residual is mix minus those four, kept as its own layer.",
        "energy_fraction_of_mix": energy,
        "frames": n_frames,
        "frame_ms": 100,
        "active_fraction": {name: float(active[name].mean()) for name in names},
        "vocal_and_music_fraction": float(both.mean()),
        "vocal_and_music_and_residual_fraction": float(triple.mean()),
        "targets_written": names,
    }
    (OUT / "separation.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
