#!/usr/bin/env python3
"""Merge run manifests into scorecard.json and append SCORE.md sections."""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import jsonschema

ROOT = Path(__file__).resolve().parent
SCORECARD_SCHEMA = json.loads((ROOT / "schemas/scorecard.schema.json").read_text())


def f1_events(pred_ms: list[int], gold_ms: list[int], tol_ms: float = 50.0) -> float:
    if not gold_ms:
        return 0.0
    matched = 0
    for g in gold_ms:
        if any(abs(g - p) <= tol_ms for p in pred_ms):
            matched += 1
    return matched / len(gold_ms)


def utility_recovery(f1_mix: float, f1_bandit: float, f1_clean: float) -> tuple[float | None, str]:
    denom = f1_clean - f1_mix
    if abs(denom) < 1e-6:
        return None, "no_ceiling_gap"
    return (f1_bandit - f1_mix) / denom, ""


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--runs", type=Path, default=ROOT / "runs")
    p.add_argument("--write-scores", action="store_true")
    args = p.parse_args()
    run_dirs = sorted(d for d in args.runs.iterdir() if (d / "run-manifest.json").is_file())
    card = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "decision": "incomplete",
        "decision_note": "Fill after downstream bracket and human ASU listen.",
        "cost_usd_total": None,
        "checkpoints": [],
        "synthetic": {
            "variant": "clean",
            "beats": {"f1_mix": 0.0, "f1_bandit": 0.0, "f1_clean": 0.0, "recovery": None, "recovery_reason": "pending"},
            "speech": {"f1_mix": 0.0, "f1_bandit": 0.0, "f1_clean": 0.0, "recovery": None, "recovery_reason": "pending"},
        },
        "asu": {"notes": "pending"},
    }
    for rd in run_dirs:
        card["checkpoints"].append(
            {
                "checkpoint_key": rd.name.split("-")[0],
                "profile_id": json.loads((rd / "run-manifest.json").read_text())["profile_id"],
                "runs": [rd.name],
                "winner": False,
            }
        )
    jsonschema.validate(card, SCORECARD_SCHEMA)
    out_json = ROOT / "scorecard.json"
    out_json.write_text(json.dumps(card, indent=2))
    if args.write_scores:
        md = ROOT / "SCORE.md"
        block = f"\n## Auto stub {card['generated_at']}\n\nRuns indexed: {len(run_dirs)}. Downstream F1 pending.\n"
        if md.exists():
            md.write_text(md.read_text() + block)
        else:
            md.write_text("# Archetype 3 BandIt scorecard\n" + block)
    print(f"wrote {out_json}")


if __name__ == "__main__":
    main()
