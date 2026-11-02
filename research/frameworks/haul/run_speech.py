"""Tape-1 local speech probes. Offline only: Silero ONNX + cached faster-whisper tiny."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_DISABLE_UPDATE_CHECK"] = "1"

HAUL = Path(__file__).resolve().parent
SPEECH = HAUL.parent / "speech"
sys.path.insert(0, str(SPEECH))

import probe  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402

WAV = HAUL / "audio" / "mix-22050.wav"
MEDIA_HASH = "sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2"
R03_PATH = HAUL / "R03-silero.json"
R04_PATH = HAUL / "R04-faster-whisper-tiny.json"
TINY_CACHE = Path.home() / ".cache" / "huggingface" / "hub" / "models--Systran--faster-whisper-tiny"


def _reason(exc: BaseException) -> str:
    name = type(exc).__name__
    text = f"{name} {exc}".lower()
    if isinstance(exc, MemoryError) or "out of memory" in text or "cannot allocate" in text:
        token = "oom"
    elif name in {
        "LocalEntryNotFoundError",
        "EntryNotFoundError",
        "RepositoryNotFoundError",
        "OfflineModeIsEnabled",
    } or "cached snapshot" in text or "weights" in text:
        token = "weights_not_present"
    else:
        token = "probe_error"
    return f"{token}:{name}"


def _write(path: Path, candidate_id: str, row_id: str, events: list, refused: bool, reason: str) -> None:
    doc = {
        "candidate_id": candidate_id,
        "row_id": row_id,
        "media_hash": MEDIA_HASH,
        "pipeline_profile": "tape-1-local",
        "seed": 0,
        "input": "mix",
        "refused": refused,
        "reason": reason if refused else "",
        "events": [] if refused else events,
    }
    path.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _tiny_weights_present() -> bool:
    ref = TINY_CACHE / "refs" / "main"
    if not ref.is_file():
        return False
    rev = ref.read_text(encoding="utf-8").strip()
    model = TINY_CACHE / "snapshots" / rev / "model.bin"
    return model.is_file() and model.stat().st_size > 1_000_000


def _clamp_conf(value: object) -> float:
    if value is None:
        return 0.5
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.5
    if number != number:
        return 0.5
    if number < 0.0:
        return 0.0
    if number > 1.0:
        return 1.0
    return number


def _span(events: list) -> int:
    total = 0
    for event in events:
        t1 = event.get("t1_ms")
        if t1 is None:
            continue
        total += max(0, int(t1) - int(event["t_ms"]))
    return total


def silero_events() -> list[dict]:
    regions = probe._speech_regions_ms(str(WAV))
    events = []
    for region in regions:
        events.append(
            {
                "t_ms": int(region["t0_ms"]),
                "t1_ms": int(region["t1_ms"]),
                "kind": "speech_onset",
                "conf": 1.0,
                "detector": "silero",
                "stem": "mixture",
            }
        )
    return events


def whisper_events() -> list[dict]:
    if probe._whisper_model is None:
        probe._whisper_model = WhisperModel(
            probe.WHISPER_MODEL,
            device="cpu",
            compute_type="int8",
            local_files_only=True,
        )
    segments, _info = probe._whisper_model.transcribe(str(WAV), word_timestamps=True)
    events: list[dict] = []
    for segment in segments:
        words = segment.words or []
        if words:
            for word in words:
                events.append(
                    {
                        "t_ms": int(round(word.start * 1000)),
                        "t1_ms": int(round(word.end * 1000)),
                        "kind": "speech_onset",
                        "conf": _clamp_conf(getattr(word, "probability", None)),
                        "detector": "faster-whisper-tiny",
                        "stem": "mixture",
                        "text": word.word.strip(),
                    }
                )
        elif segment.text and segment.text.strip():
            events.append(
                {
                    "t_ms": int(round(segment.start * 1000)),
                    "t1_ms": int(round(segment.end * 1000)),
                    "kind": "speech_onset",
                    "conf": 0.5,
                    "detector": "faster-whisper-tiny",
                    "stem": "mixture",
                    "text": segment.text.strip(),
                }
            )
    return events


def _edge(events: list, key: str):
    if not events:
        return None
    return events[0]["t_ms"] if key == "first" else events[-1]["t_ms"]


def main() -> None:
    summary: dict = {}
    try:
        r03 = silero_events()
        _write(R03_PATH, "silero-vad", "R03", r03, False, "")
        summary["r03"] = {
            "events": len(r03),
            "first_t_ms": _edge(r03, "first"),
            "last_t_ms": _edge(r03, "last"),
            "span_ms": _span(r03),
            "refused": False,
            "reason": "",
        }
    except Exception as exc:
        reason = _reason(exc)
        _write(R03_PATH, "silero-vad", "R03", [], True, reason)
        summary["r03"] = {
            "events": 0,
            "first_t_ms": None,
            "last_t_ms": None,
            "span_ms": 0,
            "refused": True,
            "reason": reason,
        }

    try:
        if not _tiny_weights_present():
            raise FileNotFoundError("weights_not_present")
        r04 = whisper_events()
        _write(R04_PATH, "faster-whisper-tiny", "R04", r04, False, "")
        tokens: list[str] = []
        for event in r04:
            tokens.extend(str(event.get("text", "")).split())
        summary["r04"] = {
            "events": len(r04),
            "first_t_ms": _edge(r04, "first"),
            "last_t_ms": _edge(r04, "last"),
            "span_ms": _span(r04),
            "refused": False,
            "reason": "",
            "sample15": " ".join(tokens[:15]),
        }
    except Exception as exc:
        reason = _reason(exc)
        _write(R04_PATH, "faster-whisper-tiny", "R04", [], True, reason)
        summary["r04"] = {
            "events": 0,
            "first_t_ms": None,
            "last_t_ms": None,
            "span_ms": 0,
            "refused": True,
            "reason": reason,
            "sample15": "",
        }

    summary["r03_path"] = str(R03_PATH)
    summary["r04_path"] = str(R04_PATH)
    print("SUMMARY " + json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
