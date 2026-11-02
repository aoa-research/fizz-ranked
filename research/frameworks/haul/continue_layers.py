"""Finish layer probes after basic-pitch's setuptools break. Skips files already written."""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STEMS = ROOT / "stems"
OUT = ROOT / "layers"
MEDIA = "sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2"
MUSIC_PY = ROOT.parent / "music" / ".venv" / "bin" / "python"
ENGINE_PY = Path("/Users/gallagher/Documents/fizz-engine/.venv/bin/python")


def run(py: Path, code: str, extra: dict | None = None) -> None:
    env = dict(os.environ)
    env.update(extra or {})
    subprocess.run([str(py), "-c", code], check=True, env=env)


def main() -> None:
    pitch_code = r"""
import json
from pathlib import Path
from basic_pitch.inference import predict
layer = %r
dest = Path(%r)
if dest.exists() and dest.stat().st_size > 0:
    print("skip", layer)
    raise SystemExit(0)
wav = str(Path(%r) / f"{layer}.wav")
_mo, _midi, notes = predict(wav)
events = []
for start_s, end_s, midi, amp, _bends in notes:
    conf = float(amp)
    conf = 0.0 if conf < 0 else (1.0 if conf > 1 else conf)
    events.append({
        "t_ms": int(round(float(start_s) * 1000)),
        "t1_ms": int(round(float(end_s) * 1000)),
        "kind": "music_onset",
        "conf": conf,
        "detector": "basic-pitch",
        "stem": "mixture" if layer == "vocals" else "music",
        "layer": layer,
        "midi": int(midi),
    })
dest.write_text(json.dumps({
    "candidate_id": "basic-pitch",
    "row_id": "L-pitch-" + layer,
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": layer,
    "refused": False,
    "reason": "",
    "layer": layer,
    "events": events,
}))
print(layer, len(events))
"""
    for layer in ("vocals", "bass", "other", "drums"):
        dest = OUT / f"basic-pitch-{layer}.json"
        run(MUSIC_PY, pitch_code % (layer, str(dest), str(STEMS), MEDIA), {"HF_HUB_OFFLINE": "1"})

    crepe_dest = OUT / "crepe-vocals.json"
    if not crepe_dest.exists():
        run(
            MUSIC_PY,
            r"""
import json, math
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchcrepe
wav = Path(%r) / "vocals.wav"
audio, sr = sf.read(wav, dtype="float32", always_2d=False)
if audio.ndim > 1:
    audio = audio.mean(axis=1)
audio_t = torch.from_numpy(np.ascontiguousarray(audio)).float().unsqueeze(0)
pitch, periodicity = torchcrepe.predict(audio_t, sr, model="tiny", device="cpu", batch_size=128, return_periodicity=True)
pitch = pitch.squeeze(0).cpu().numpy()
periodicity = periodicity.squeeze(0).cpu().numpy()
gated = torchcrepe.threshold.Hysteresis()(torch.from_numpy(pitch).unsqueeze(0), torch.from_numpy(periodicity).unsqueeze(0)).squeeze(0).cpu().numpy()
hop_ms = (sr // 100) / sr * 1000.0
events = []
i = 0
n = len(gated)
while i < n:
    if not math.isfinite(float(gated[i])):
        i += 1
        continue
    j = i
    while j + 1 < n and math.isfinite(float(gated[j + 1])):
        j += 1
    seg = gated[i:j+1]
    seg = seg[np.isfinite(seg)]
    events.append({
        "t_ms": int(round(i * hop_ms)),
        "t1_ms": int(round(j * hop_ms)),
        "kind": "mixed_unclear",
        "conf": float(np.median(periodicity[i:j+1])),
        "detector": "torchcrepe-tiny",
        "stem": "mixture",
        "layer": "vocals",
        "median_hz": float(np.median(seg)) if len(seg) else None,
        "gate": "torchcrepe.threshold.Hysteresis",
    })
    i = j + 1
per = periodicity[np.isfinite(periodicity)]
doc = {
    "candidate_id": "torchcrepe-tiny",
    "row_id": "L-crepe-vocals",
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": "vocals",
    "refused": False,
    "reason": "",
    "pitch_summary": {
        "frame_count": int(len(pitch)),
        "periodicity_p50": float(np.percentile(per, 50)),
        "periodicity_p90": float(np.percentile(per, 90)),
        "voiced_fraction": float(np.isfinite(gated).mean()),
        "run_count": len(events),
    },
    "events": events,
}
Path(%r).write_text(json.dumps(doc, indent=2))
print("crepe", len(events), doc["pitch_summary"])
"""
            % (str(STEMS), MEDIA, str(crepe_dest)),
            {"HF_HUB_OFFLINE": "1"},
        )

    meter_code = r"""
import json
from pathlib import Path
from fizz_engine.onsets import detect_hpss_onsets
from fizz_engine.meter import fit_meter, voters, tactus_beat_residual, weighted_mean_abs_residual, OWNER_E_K1_MAX_MS
layer = %r
dest = Path(%r)
wav = Path(%r) / f"{layer}.wav"
perc, harm = detect_hpss_onsets(wav)
meter = fit_meter(perc, harm, wav)
bpm = meter.bpm if meter.bpm is not None else meter.score_bpm
origin = meter.origin_ms if meter.bpm is not None else meter.score_origin_ms
vote = voters(perc)
residual = float(tactus_beat_residual(vote, origin, bpm)) if bpm else None
e_k1 = float(weighted_mean_abs_residual(vote, origin, bpm, 1)) if bpm else None
cleared = residual is not None and residual <= OWNER_E_K1_MAX_MS and meter.meter_owner != "none" and meter.grid_subdiv is not None
doc = {
    "candidate_id": "librosa-beat-track",
    "row_id": "L-meter-" + layer,
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": layer,
    "refused": False,
    "reason": "",
    "meter": {
        "owner": meter.meter_owner,
        "shipped_bpm": meter.bpm,
        "score_bpm": meter.score_bpm,
        "origin_ms": origin,
        "grid_subdiv": meter.grid_subdiv,
        "beat_residual_ms": residual,
        "e_k1_ms": e_k1,
        "owner_gate_ms": OWNER_E_K1_MAX_MS,
        "gate_result": "cleared" if cleared else "refused",
        "voter_count": len(vote),
        "percussive_onsets": len(perc),
        "harmonic_onsets": len(harm),
        "warnings": list(meter.warnings),
    },
    "events": [],
}
dest.write_text(json.dumps(doc, indent=2))
print(layer, json.dumps(doc["meter"]))
"""
    env = {
        "PYTHONPATH": "/Users/gallagher/Documents/fizz-engine/src:/Users/gallagher/Documents/fizz-format/src",
    }
    for layer in ("drums", "music", "vocals"):
        run(ENGINE_PY, meter_code % (layer, str(OUT / f"meter-{layer}.json"), str(STEMS), MEDIA), env)


if __name__ == "__main__":
    main()
