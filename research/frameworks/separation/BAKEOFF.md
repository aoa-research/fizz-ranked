# EN-SEP bake-off — pick the hybrid stack

> **Archive notice — 1 November 2026:** `beta-archive`. No separator bake-off is scheduled for Alpha.

Selection in § “Selecting the hybrid” waits on the [Tape 1 ledger](../../docs/research/TAPE-1.md). Until every row there is `ran` or `refused`, this page is the scoring rule, not a decision.

**Goal:** Choose a **hybrid** separator policy for lane EN-SEP without re-reading upstream docs. **Do not** change meter constants.

**Fixtures (minimum):** EN-SEP exhibit encode + one **music-only** gold clip (per [BUILD-ENGINE-ALGO.md](../../docs/prd/BUILD-ENGINE-ALGO.md)).

**Procedure:** For each candidate, run the four text prompts and Demucs drums on **~15 s chunks of the original mix**, stitch, apply overlap/louder-stem rules from [NOTES.md](NOTES.md). Export a **`background_music`** stem WAV for metering.

**Meter (unchanged):** Run the **existing** `fizz-engine` meter on the **`background music`** stem only. Constants stay fixed: snap **12 ms**, coverage margin **0.04**, subdivision menu **{2,4} / {3,6} / {5,7}**, owner beat-residual gate **40 ms**. Read beat residual from the scorecard the engine already emits. **Do not retune.**

| Outcome | Meaning |
|--------|---------|
| Music-stem beat residual **< 40 ms** and grid ships | **Pass** for that stack’s music bed |
| Music-stem beat residual **≥ 40 ms** | **Successful refusal** for that clip (valid EN-SEP answer) |
| Install / OOM / corrupt audio | **Failed run** (fix environment, not constants) |

---

## Comparison table

| Stack | Stem it is allowed to produce | License gate | What a pass is |
|-------|------------------------------|--------------|----------------|
| **SAM Audio Small** (`facebook/sam-audio-small`) | Text stems: `person speaking`, `singing voice`, `drums`, `background music` (parallel on original mix) | **SAM License** — royalty-free with trade-control limits; redistribute weights only under SAM License; HF access required | **`background music`** stem: beat residual **< 40 ms** on existing meter with fixed snap/coverage/menu; grid ships |
| **AudioSep base** (`audiosep_base_4M_steps.ckpt` + `audiosep_base.yaml`) | Same four **text** prompts on original mix | **MIT** code; **checkpoint rights** must be cleared before product | Same **music-stem** residual **< 40 ms** rule |
| **Demucs `htdemucs`** | **`drums` only** (second opinion on same chunks; `--two-stems=drums`) | **MIT** code; **official weights research-only** — bake-off OK, **not** product ship | Does not solo-pass EN-SEP; contributes **drums** slot only. Hybrid pass still judged on **SAM/AudioSep `background music`** stem residual **< 40 ms** |
| **Hybrid (selected)** | Text stems from **winning text stack** + **Demucs drums** where PRD second probe applies; **ambience** = leftover, **no** peak-pick | Text winner must pass **SAM or MIT+checkpoint** gate; Demucs drums stay **research-only** in product until weights swap | **`background music`** from text winner with stitched chunks + overlap rules: residual **< 40 ms**; optional ear check that Demucs drums reduced speech leak on `drums` prompt failures |

---

## Selecting the hybrid

1. **Install** candidates per [NOTES.md](NOTES.md) on a CUDA or ≥ 32 GB RAM host (not the 8 GB M2 pin machine).
2. **Run text stacks** (SAM Small vs AudioSep base) with identical prompts, chunking, and stitch rules.
3. **Run Demucs `htdemucs`** drums on the same chunk boundaries from the **original** mix.
4. **Score** each text stack’s **`background music`** export through the **unchanged** `fizz-engine` meter.
5. **Pick text winner:** lowest music-stem beat residual among stacks that **pass**; if none pass, lane **refusal** stands — note which stack refused cleanly vs which failed install.
6. **Fix drums:** If SAM/AudioSep **`drums`** prompt leaks speech, prefer **Demucs drums** in the hybrid map for onsets (louder-stem rule still applies vs other stems).
7. **Record** hybrid recipe in bake-off log: text model id, Demucs model id `htdemucs`, chunk length, overlap ms, fixture hashes.

**Forbidden in this bake-off:** retuning snap 12 ms, coverage 0.04, or subdivision menu; entering separation inside `fizz convert`; using Demucs vocals/bass/other as product stems under research-only weights.
