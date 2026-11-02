"""Re-run local detectors on simultaneous Open-Unmix layers. One process at a time."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STEMS = ROOT / "stems"
OUT = ROOT / "layers"
MEDIA = "sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2"
MUSIC_PY = ROOT.parent / "music" / ".venv" / "bin" / "python"
SPEECH_PY = ROOT.parent / "speech" / ".venv" / "bin" / "python"
ENGINE_PY = Path("/Users/gallagher/Documents/fizz-engine/.venv/bin/python")
ENV_ENGINE = {
    "PYTHONPATH": "/Users/gallagher/Documents/fizz-engine/src:/Users/gallagher/Documents/fizz-format/src",
    "HF_HUB_OFFLINE": "1",
}
LAYERS = ("vocals", "drums", "bass", "other", "residual", "music")


def run(py: Path, code: str, env: dict | None = None) -> None:
    merged = dict(**{k: v for k, v in (env or {}).items()})
    subprocess.run([str(py), "-c", code], check=True, env={**dict(**__import__("os").environ), **merged})


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    run(
        ENGINE_PY,
        r"""
import json
from pathlib import Path
import numpy as np
import soundfile as sf

stems = Path(%r)
out = Path(%r)
sr = 44100
hop = sr // 10
drums, _ = sf.read(stems / "drums.wav", dtype="float32", always_2d=True)
bass, _ = sf.read(stems / "bass.wav", dtype="float32", always_2d=True)
other, _ = sf.read(stems / "other.wav", dtype="float32", always_2d=True)
n = min(len(drums), len(bass), len(other))
music = drums[:n] + bass[:n] + other[:n]
sf.write(stems / "music.wav", music, sr)
mix, _ = sf.read(stems.parent / "audio" / "mix-44100.wav", dtype="float32", always_2d=True)
names = ["vocals", "drums", "bass", "other", "residual", "music"]

def mono(path):
    y, _ = sf.read(path, dtype="float32", always_2d=True)
    return y.mean(axis=1)

def frames(y):
    n = int(np.ceil(len(y) / hop))
    pad = np.zeros(n * hop, dtype=np.float32)
    pad[: len(y)] = y
    f = pad.reshape(n, hop)
    return np.sqrt(np.mean(f * f, axis=1) + 1e-12)

mix_f = frames(mono(stems.parent / "audio" / "mix-44100.wav"))
curves = {name: frames(mono(stems / f"{name}.wav")) for name in names}
n = min(len(mix_f), *(len(c) for c in curves.values()))
mix_f = mix_f[:n]
gate = 0.05 * float(np.percentile(mix_f, 95))
active = {name: curves[name][:n] > gate for name in names}
vocal = active["vocals"]
report = {
    "gate": "frame rms > 0.05 * mix 95th-percentile frame rms",
    "gate_value": gate,
    "active_fraction": {name: float(active[name].mean()) for name in names},
    "vocal_and_drums": float((vocal & active["drums"]).mean()),
    "vocal_and_bass": float((vocal & active["bass"]).mean()),
    "vocal_and_other": float((vocal & active["other"]).mean()),
    "vocal_and_music": float((vocal & active["music"]).mean()),
    "vocal_and_residual": float((vocal & active["residual"]).mean()),
    "all_three_vocal_music_residual": float((vocal & active["music"] & active["residual"]).mean()),
}
(out / "overlap-absolute.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
"""
        % (str(STEMS), str(OUT)),
        ENV_ENGINE,
    )

    onset_code = r"""
import json
from pathlib import Path
from fizz_engine.onsets import detect_music_onsets
layer = %r
wav = Path(%r) / f"{layer}.wav"
out = Path(%r) / f"librosa-{layer}.json"
events = detect_music_onsets(wav)
kind = "music_onset"
stem = {"vocals": "mixture", "residual": "ambient"}.get(layer, "music")
doc = {
    "candidate_id": "librosa-onset",
    "row_id": "L-onset-" + layer,
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": layer,
    "refused": False,
    "reason": "",
    "layer": layer,
    "events": [
        {"t_ms": ev.t_ms, "t1_ms": None, "kind": kind, "conf": ev.conf, "detector": "librosa.onset", "stem": stem, "layer": layer}
        for ev in events
    ],
}
out.write_text(json.dumps(doc))
print(layer, len(events))
"""
    for layer in LAYERS:
        run(ENGINE_PY, onset_code % (layer, str(STEMS), str(OUT), MEDIA), ENV_ENGINE)

    silero_code = r"""
import json
from pathlib import Path
import torch
from faster_whisper.audio import decode_audio
from silero_vad import get_speech_timestamps, load_silero_vad
layer = %r
wav = str(Path(%r) / f"{layer}.wav")
audio = decode_audio(wav, sampling_rate=16000)
stamps = get_speech_timestamps(torch.from_numpy(audio), load_silero_vad(onnx=True), sampling_rate=16000)
events = []
for chunk in stamps:
    t0 = int(round(chunk["start"] / 16000 * 1000))
    t1 = int(round(chunk["end"] / 16000 * 1000))
    events.append({"t_ms": t0, "t1_ms": t1, "kind": "speech_onset", "conf": 1.0, "detector": "silero", "stem": "speech", "layer": layer})
doc = {
    "candidate_id": "silero-vad",
    "row_id": "L-silero-" + layer,
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": layer,
    "refused": False,
    "reason": "",
    "layer": layer,
    "voiced_ms": sum(e["t1_ms"] - e["t_ms"] for e in events),
    "events": events,
}
Path(%r).write_text(json.dumps(doc))
print(layer, len(events), doc["voiced_ms"])
"""
    for layer in LAYERS:
        run(
            SPEECH_PY,
            silero_code % (layer, str(STEMS), MEDIA, str(OUT / f"silero-{layer}.json")),
            {"HF_HUB_OFFLINE": "1"},
        )

    whisper_code = r"""
import json
from pathlib import Path
from faster_whisper import WhisperModel
layer = %r
wav = str(Path(%r) / f"{layer}.wav")
model = WhisperModel("tiny", device="cpu", compute_type="int8")
segments, _info = model.transcribe(wav, word_timestamps=True)
events = []
for segment in segments:
    if segment.words:
        for word in segment.words:
            events.append({
                "t_ms": int(round(word.start * 1000)),
                "t1_ms": int(round(word.end * 1000)),
                "kind": "speech_onset",
                "conf": float(getattr(word, "probability", 0.5) or 0.5),
                "detector": "faster-whisper-tiny",
                "stem": "speech",
                "layer": layer,
                "text": word.word.strip(),
            })
    elif segment.text.strip():
        events.append({
            "t_ms": int(round(segment.start * 1000)),
            "t1_ms": int(round(segment.end * 1000)),
            "kind": "speech_onset",
            "conf": 0.5,
            "detector": "faster-whisper-tiny",
            "stem": "speech",
            "layer": layer,
            "text": segment.text.strip(),
        })
doc = {
    "candidate_id": "faster-whisper-tiny",
    "row_id": "L-whisper-" + layer,
    "media_hash": %r,
    "pipeline_profile": "tape-1-local-layers",
    "seed": 0,
    "input": layer,
    "refused": False,
    "reason": "",
    "layer": layer,
    "events": events,
}
Path(%r).write_text(json.dumps(doc))
print(layer, len(events))
"""
    for layer in ("vocals", "drums", "other", "residual"):
        run(
            SPEECH_PY,
            whisper_code % (layer, str(STEMS), MEDIA, str(OUT / f"whisper-{layer}.json")),
            {"HF_HUB_OFFLINE": "1"},
        )

    pitch_code = r"""
import json
from pathlib import Path
from basic_pitch.inference import predict
layer = %r
wav = str(Path(%r) / f"{layer}.wav")
_mo, _midi, notes = predict(wav)
events = []
for start_s, end_s, midi, amp, _bends in notes:
    conf = float(amp)
    if conf > 1:
        conf = 1.0
    if conf < 0:
        conf = 0.0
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
doc = {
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
}
Path(%r).write_text(json.dumps(doc))
print(layer, len(events))
"""
    for layer in ("vocals", "bass", "other", "drums"):
        run(MUSIC_PY, pitch_code % (layer, str(STEMS), MEDIA, str(OUT / f"basic-pitch-{layer}.json")), {"HF_HUB_OFFLINE": "1"})

    crepe_code = r"""
import json, math
from pathlib import Path
import numpy as np
import soundfile as sf
import torch
import torchcrepe
layer = "vocals"
wav = Path(%r) / "vocals.wav"
audio, sr = sf.read(wav, dtype="float32", always_2d=False)
if audio.ndim > 1:
    audio = audio.mean(axis=1)
audio_t = torch.from_numpy(np.ascontiguousarray(audio)).float().unsqueeze(0)
pitch, periodicity = torchcrepe.predict(audio_t, sr, model="tiny", device="cpu", batch_size=128, return_periodicity=True)
pitch = pitch.squeeze(0).cpu().numpy()
periodicity = periodicity.squeeze(0).cpu().numpy()
gated = torchcrepe.threshold.Hysteresis()(torch.from_numpy(pitch).unsqueeze(0), torch.from_numpy(periodicity).unsqueeze(0)).squeeze(0).cpu().numpy()
hop_ms = (sr // 100) / sr * 1000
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
        "median_hz": float(np.median(seg)),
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
    run(MUSIC_PY, crepe_code % (str(STEMS), MEDIA, str(OUT / "crepe-vocals.json")), {"HF_HUB_OFFLINE": "1"})

    meter_code = r"""
import json
from pathlib import Path
from fizz_engine.onsets import detect_hpss_onsets
from fizz_engine.meter import fit_meter, voters, tactus_beat_residual, weighted_mean_abs_residual, OWNER_E_K1_MAX_MS
layer = %r
wav = Path(%r) / f"{layer}.wav"
perc, harm = detect_hpss_onsets(wav)
meter = fit_meter(perc, harm, wav)
bpm = meter.bpm if meter.bpm is not None else meter.score_bpm
origin = meter.origin_ms if meter.bpm is not None else meter.score_origin_ms
vote = voters(perc)
residual = None
e_k1 = None
if bpm:
    residual = float(tactus_beat_residual(vote, origin, bpm))
    e_k1 = float(weighted_mean_abs_residual(vote, origin, bpm, 1))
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
        "gate_result": "cleared" if residual is not None and residual <= OWNER_E_K1_MAX_MS and meter.meter_owner != "none" else "refused",
        "voter_count": len(vote),
        "percussive_onsets": len(perc),
        "harmonic_onsets": len(harm),
        "warnings": list(meter.warnings),
    },
    "events": [],
}
Path(%r).write_text(json.dumps(doc, indent=2))
print(layer, json.dumps(doc["meter"]))
"""
    for layer in ("drums", "music", "vocals"):
        run(ENGINE_PY, meter_code % (layer, str(STEMS), MEDIA, str(OUT / f"meter-{layer}.json")), ENV_ENGINE)


if __name__ == "__main__":
    main()
