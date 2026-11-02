# EN-SEP separation research pin

> **Archive notice — 1 November 2026:** `beta-archive`. Frozen separation research; not part of the Alpha runtime or implementation plan.

> **Skip (2026-10-30):** Model weights were **not** downloaded on this machine. Host is an Apple M2 with **8 GB RAM** (~18 GB free disk). SAM Audio Small needs on the order of **10 GB RAM** with rankers disabled (more with reranking / span prediction). Demucs official weights are **research-use only** and are not product-shippable per [PRD-1](../../docs/prd/PRD-1-fizz-engine.md). Run installs and inference on a **CUDA GPU** or a machine with **≥ 32 GB RAM** using the commands below.

**Lane:** [BUILD-ENGINE-ALGO.md — EN-SEP](../../docs/prd/BUILD-ENGINE-ALGO.md#en-sep--performances-before-the-picker)  
**Prior art row:** [prd-1-prior-art.md — Separation](../../docs/research/prd-1-prior-art.md)

This directory is notes and a stub interface only. Nothing here is imported by `fizz-engine`.

---

## Shared Mac / EN-SEP procedure (all text stacks)

Use on the **original mix** (mono or stereo decode from the rights-clean encode). Do **not** chain prompts (no “remove speech then separate music”).

| Setting | Value |
|--------|--------|
| Prompting | **Text only** on this pin (no visual / span prompts for v1 bake-off) |
| Chunk length | **~15 s**; stitch outputs with consistent crossfade or equal-power overlap (document overlap in the bake-off run log) |
| SAM `predict_spans` | **`False`** |
| SAM `reranking_candidates` | **`1`** |
| SAM rankers | **Off** if memory blows up (keep `reranking_candidates=1`; do not enable Judge / multi-candidate reranking) |
| Prompts (four parallel runs on the **same** mix) | `person speaking`, `singing voice`, `drums`, `background music` |
| Overlap rule | If one onset lands in two stems, assign it to the **louder** stem at that instant |
| Ambience | **Leftover** mix after stem assignment; **do not** peak-pick ambience |
| Demucs role | **`htdemucs`** **`drums`** stem only, as **second opinion** on the same ~15 s chunks (also from the original mix), per PRD second probe |

**Pass (lane):** The **`background music`** stem’s beat residual is **under 40 ms** and the **existing** `fizz-engine` meter ships a grid with **unchanged** constants: snap **12 ms**, coverage margin **0.04**, subdivision menu **{2,4} / {3,6} / {5,7}**. If residual stays **over 40 ms**, the clip correctly stays **`raw`** — that is a **successful refusal**, not a failed install.

**Do not:** enter `fizz convert` from this research tree, store lyrics/audio inside `.fizz`, or retune meter constants.

---

## 1. SAM Audio (primary text probe)

| Field | Value |
|-------|--------|
| **Repo** | https://github.com/facebookresearch/sam-audio |
| **License** | [SAM License](https://github.com/facebookresearch/sam-audio/blob/main/LICENSE) — royalty-free grant with **Trade Controls** / export limits; redistribution of weights or derivatives must stay **under the SAM License** (include license on redistribution). |
| **Weights in product?** | **Conditionally yes** if counsel accepts SAM License terms (trade-control compliance, redistribution clause). Request HF access before download. |
| **Smallest model id** | `facebook/sam-audio-small` |
| **HF** | https://huggingface.co/facebook/sam-audio-small |

**Upstream requirements (README, verified 2026-10-30):** Python **≥ 3.11**; CUDA GPU recommended.

**Install (CUDA or ≥ 32 GB RAM machine):**

```bash
git clone https://github.com/facebookresearch/sam-audio.git
cd sam-audio
python3.11 -m venv .venv && source .venv/bin/activate   # any Python >= 3.11
pip install .
hf auth login   # after HF access to facebook/sam-audio-* is granted
```

**Inference knobs for EN-SEP (from upstream README):**

```python
result = model.separate(batch, predict_spans=False, reranking_candidates=1)
```

Use lowercase noun-phrase prompts where possible (`person speaking`, not “A person is speaking”). Map outputs to stems per the four prompts above; **`drums`** prompt is SAM’s opinion — compare against Demucs drums in the bake-off.

**Memory:** Small + `reranking_candidates=1` + rankers disabled is the minimum practical footprint; still plan **~10 GB+** RAM. If OOM, shorter chunks or GPU with more VRAM — do not enable reranking on 8 GB hosts.

---

## 2. AudioSep (alternate text probe)

| Field | Value |
|-------|--------|
| **Repo** | https://github.com/Audio-AGI/AudioSep |
| **License** | **MIT** (code) |
| **Weights in product?** | **Verify checkpoint terms** on Hugging Face before shipping; base weights are not automatically MIT — treat as a **rights gate** until counsel clears the specific checkpoint file. Code is MIT. |
| **Smallest model id** | Base checkpoint **`audiosep_base_4M_steps.ckpt`** with config **`config/audiosep_base.yaml`** |
| **Checkpoint URL** | https://huggingface.co/spaces/Audio-AGI/AudioSep/tree/main/checkpoint (`audiosep_base_4M_steps.ckpt`) |

**Upstream environment (environment.yml, verified 2026-10-30):** Conda env pins **Python 3.10.9**, PyTorch **1.13.1**, CUDA **11.6** (Linux + NVIDIA channel). Official setup path is conda, not pip-only.

**Install (CUDA GPU machine — upstream `environment.yml` is Linux-oriented):**

```bash
git clone https://github.com/Audio-AGI/AudioSep.git
cd AudioSep
conda env create -f environment.yml
conda activate AudioSep
mkdir -p checkpoint
# Download audiosep_base_4M_steps.ckpt into checkpoint/ (HF tree above)
```

**Inference:** 32 kHz processing; use `inference(..., use_chunk=True)` for long files (~15 s chunks align with EN-SEP). Same four text prompts on the **original** mix.

**Role in bake-off:** Head-to-head against SAM on text stems; does **not** replace Demucs for the drums second opinion.

---

## 3. Demucs `htdemucs` (drums second opinion)

| Field | Value |
|-------|--------|
| **Repo** | https://github.com/facebookresearch/demucs |
| **License** | **MIT** (code) |
| **Weights in product?** | **No** — official pretrained weights are **research-use only** ([demucs#327](https://github.com/facebookresearch/demucs/issues/327)); same rule as [prd-1-prior-art.md](../../docs/research/prd-1-prior-art.md). OK for **lab bake-off**, not for product binaries. |
| **Smallest model id to try first** | **`htdemucs`** (default `-n htdemucs`; not `htdemucs_ft`, which is 4× slower) |
| **PyPI** | `demucs` package pulls default weights on first run |

**Upstream requirements (README, verified 2026-10-30):** Python **≥ 3.8**.

**Install (CUDA or ≥ 32 GB RAM machine):**

```bash
python3 -m pip install -U demucs
```

**Separate drums only (same chunks as text stacks), from original mix:**

```bash
demucs -n htdemucs --two-stems=drums --segment 15 "path/to/chunk.wav"
# If GPU OOM: reduce --segment (HT demucs max ~7.8 s per upstream note) or use -d cpu
```

**EN-SEP use:** Export **`drums.wav`** per chunk, stitch, and use where SAM **`drums`** prompt leaks speech or room noise. Do **not** treat Demucs vocals/bass/other as shipped product stems unless weights are replaced with a cleared alternative.

---

## 4. Hybrid intent (see `BAKEOFF.md`)

- **Text slot:** winner between SAM Audio Small and AudioSep base on the four prompts (parallel on original mix).
- **Drums slot:** Demucs `htdemucs` drums as second opinion (research weights — bake-off only).
- **Music bed for meter pass:** stitched **`background music`** stem from the winning text stack; score with existing `fizz-engine` meter and **40 ms** gate.

---

## 5. What was not done on 2026-10-30

- No `pip install` of sam-audio, AudioSep, or demucs in this repo.
- No git clone of multi-GB upstream repos under `separation/`.
- No checkpoint or `.th` / `.ckpt` weight files downloaded anywhere in this project from this pin.
