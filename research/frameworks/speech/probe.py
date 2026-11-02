"""Smoke probe for the speech research stack (Silero VAD + faster-whisper tiny)."""

from __future__ import annotations

from typing import Any

import torch
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
from silero_vad import get_speech_timestamps, load_silero_vad

VAD_DETECTOR = "silero"
WORD_DETECTOR = "faster-whisper"
WHISPER_MODEL = "tiny"
WHISPER_MODEL_LABEL = "faster-whisper-tiny"
SAMPLE_RATE = 16000

_vad_model = None
_whisper_model = None


def _vad() -> Any:
    global _vad_model
    if _vad_model is None:
        _vad_model = load_silero_vad(onnx=True)
    return _vad_model


def _whisper() -> WhisperModel:
    global _whisper_model
    if _whisper_model is None:
        _whisper_model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    return _whisper_model


def _speech_regions_ms(wav_path: str) -> list[dict[str, int]]:
    audio = decode_audio(wav_path, sampling_rate=SAMPLE_RATE)
    wav = torch.from_numpy(audio)
    stamps = get_speech_timestamps(wav, _vad(), sampling_rate=SAMPLE_RATE)
    regions: list[dict[str, int]] = []
    for chunk in stamps:
        t0_ms = int(round(chunk["start"] / SAMPLE_RATE * 1000))
        t1_ms = int(round(chunk["end"] / SAMPLE_RATE * 1000))
        regions.append({"t0_ms": t0_ms, "t1_ms": t1_ms})
    return regions


def _words_ms(wav_path: str) -> list[dict[str, int | str]]:
    segments, _info = _whisper().transcribe(wav_path, word_timestamps=True)
    words: list[dict[str, int | str]] = []
    for segment in segments:
        if segment.words:
            for word in segment.words:
                words.append(
                    {
                        "t0_ms": int(round(word.start * 1000)),
                        "t1_ms": int(round(word.end * 1000)),
                        "text": word.word.strip(),
                    }
                )
        elif segment.text.strip():
            words.append(
                {
                    "t0_ms": int(round(segment.start * 1000)),
                    "t1_ms": int(round(segment.end * 1000)),
                    "text": segment.text.strip(),
                }
            )
    return words


def probe(wav_path: str) -> dict[str, Any]:
    return {
        "stack": "speech",
        "speech_regions": _speech_regions_ms(wav_path),
        "words": _words_ms(wav_path),
        "model": WHISPER_MODEL_LABEL,
    }


if __name__ == "__main__":
    import json
    import sys

    path = sys.argv[1] if len(sys.argv) > 1 else "silence_1s.wav"
    print(json.dumps(probe(path), indent=2))
