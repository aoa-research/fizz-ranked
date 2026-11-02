# Phase 1 separation implementation

> **Archive notice — 1 November 2026:** `beta-archive`. This implementation record is frozen and is not an active Phase 1 plan.

**Decision:** Phase 1 exploratory runs use the pinned **`bandit-infer`** package (`v2-multi` / `checkpoint-multi.ckpt`) on **CPU** via `worker/adapter.py`. Python **3.12** is supported per `bandit-infer` classifiers.

**Not Phase 1 runtime:** upstream [bandit-v2](https://github.com/kwatcharasupat/bandit-v2) Hydra `inference.py` graph. That path remains documented for Phase 2 parity work only.

**Authority:** `profiles/local-cpu-smoke.yaml` is `exploratory`. `profiles/bandit-v2-multi.yaml` still declares `cuda-canonical` for the tournament profile; Phase 1 does **not** grant CUDA-canonical authority on Mac smoke.

**CUDA parity:** unchecked — no recorded fixture match against official stems on GPU yet.

**Vendor pin:** `worker/VENDOR.lock` → `bandit_infer_commit=8f76499a32112c68f793dab8fe1a00d49b4fbfd5`.
