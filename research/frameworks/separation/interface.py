"""EN-SEP separation stub — no weights on the 8 GB research Mac.

See NOTES.md for install and inference on a CUDA or ≥32 GB RAM machine.
"""

from __future__ import annotations

from pathlib import Path

_MACHINE_LIMIT = (
    "Apple M2 host with 8 GB RAM (~18 GB free disk); SAM Audio Small alone "
    "needs on the order of 10 GB RAM with rankers disabled."
)
_NOTES_POINTER = (
    "research/frameworks/separation/NOTES.md — sections "
    "'Shared Mac / EN-SEP procedure', '1. SAM Audio', '2. AudioSep', "
    "and '3. Demucs htdemucs' (Install blocks)."
)


def separate(wav_path: str | Path, prompt: str) -> None:
    """Separate ``prompt`` from ``wav_path`` into stem WAVs (not implemented here).

    Raises:
        RuntimeError: Always on this machine; separation requires a larger host
            and the procedure in NOTES.md.
    """
    _ = (Path(wav_path), prompt)
    raise RuntimeError(
        f"EN-SEP separation is not available on this machine ({_MACHINE_LIMIT}). "
        f"Follow {_NOTES_POINTER} on a CUDA GPU or a machine with at least 32 GB RAM. "
        "Model weights were not downloaded on 2026-10-30."
    )
