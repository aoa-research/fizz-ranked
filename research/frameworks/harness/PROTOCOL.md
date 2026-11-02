# Bake-off protocol

> **Archive notice — 1 November 2026:** `beta-archive`. This protocol applies only to the frozen automated-authoring experiments.

Shared contract for every research stack under `research/frameworks/`. Stacks emit this shape; the harness scores it against gold labels. Nothing here imports `fizz-engine`.

Law: [BUILD-ENGINE-ALGO.md](../../../docs/prd/BUILD-ENGINE-ALGO.md), theory §7–§8 in [FIZZ-TRANSIENT-THEORY.md](../../../docs/prd/FIZZ-TRANSIENT-THEORY.md).

---

## 1. Probe result (required envelope)

Every candidate run returns one JSON-serializable object:

```json
{
  "candidate_id": "librosa-hpss",
  "media_hash": "sha256:…",
  "pipeline_profile": "string",
  "seed": 0,
  "refused": false,
  "reason": "",
  "events": []
}
```

| Field | Rule |
|---|---|
| `refused` | `true` when the stack cannot produce a comparable tape (missing weights, OOM, missing transcript for MFA, etc.). |
| `reason` | Empty when `refused` is false. When refused, a short machine-readable cause (e.g. `weights_not_present`, `no_transcript`). |
| `events` | May be empty when refused. When not refused, every emitted observation is one event object below. |

Determinism splits in two. Perception (`P`) is pinned-profile reproducibility: two runs on the same machine, profile, and seed should serialize the same claims, and a rerun on another backend is judged by a declared tolerance, not by bit identity. The compiler (`C`) and verifier (`V`), given a frozen evidence graph, policy, and correction set, must be byte-identical. A media hash does not imply either of those.

---

## 2. Event shape

Each event:

```json
{
  "t_ms": 1234.5,
  "t1_ms": null,
  "kind": "music_beat",
  "conf": 0.82,
  "detector": "librosa.onset.v1",
  "stem": "music"
}
```

| Field | Type | Rule |
|---|---|---|
| `t_ms` | number | Raw detector time on the media clock in milliseconds. Immutable evidence; never a snapped grid time. |
| `t1_ms` | number or `null` | Optional interval end (e.g. speech region). `null` for point onsets. |
| `kind` | enum | Exactly one of: `speech_onset`, `sung_onset`, `music_beat`, `music_onset`, `edit_cut`, `mixed_unclear`. |
| `conf` | number | Confidence in `[0, 1]`. |
| `detector` | string | Candidate id plus version suffix (matches [candidates.json](candidates.json) `id` where applicable). |
| `stem` | enum | Exactly one of: `speech`, `sung`, `music`, `ambient`, `mixture`. |

Typing and stream semantics follow EN-TYPE and EN-SEP: speech-class events do not vote for meter; `edit_cut` never owns meter; ambience is not peak-picked for separation leftovers.

---

## 3. Frozen meter constants (not negotiable in the bake-off)

These match BUILD-ENGINE-ALGO §1 and theory Test C–D. A stack that only wins by changing them is **disqualified** (`score.disqualified(True)`).

| Constant | Value |
|---|---|
| Snap budget θ | **12 ms** |
| Coverage margin Δ | **0.04** |
| Subdivision menu (order) | **{2, 4}**, then **{3, 6}**, then **{5, 7}** |
| Owner beat-residual gate | **40 ms** |

Also fixed for comparison runs: prior band 100–135 BPM names the tactus class; it is **not** a loss term. Candidates may not move BPM by retuning the meter, phase search budget, or subdivision tolls.

---

## 4. Scoring

### 4.1 Per class, never one blended F

Gold clips (theory §8) carry human references per stream and class. Scoring uses onset (and where labeled, beat) agreement **per class**:

- `speech_onset`
- `sung_onset`
- `music_beat` / `music_onset` (as labeled on the clip)
- `edit_cut`
- `mixed_unclear` (review queue; reported but not merged into a single headline number)

Production scoring calls **mir_eval** on each class slice. This harness ships **`score.py`** with `class_f()` so unit tests run with **no third-party imports**; numbers should track mir_eval within the declared window.

A single macro F-measure across all classes is **forbidden** for pick decisions (prior-art and EN-DET pass rule).

### 4.2 What each candidate may improve

See [candidates.json](candidates.json) `movable_metric`. Each detector is allowed to move **one** declared metric. It must not improve EN-TAC or EN-SUB by nudging θ, Δ, the subdivision menu, or the 40 ms owner gate.

| Layer (theory §8 failure address) | Example metric |
|---|---|
| Detection | Class onset F |
| Separation | Music-stem beat residual under fixed meter |
| Typing | Speech region error, syllable error, pitch-hold accuracy, note-onset F |
| Cuts | Cut agreement with label |

If a miss could be blamed on two layers, the clip is not used to pick a winner until the fixture isolates one layer.

### 4.3 What remains unproved (theory §7)

The bake-off exists to test these hypotheses on gold fixtures—not to prove them in prose:

- Separation isolates a meter-owning bed on target clips.
- Speech and sung onsets are typed with sufficient recall.
- The 12 ms snap budget survives detector and timing noise.
- Ownership distinguishes periodic vocal from vocal synchronized to a quieter bed.
- Phase concentration separates lock, 3:2, 4:3, 5:4, and coincidence.
- Piecewise segments are enough for the corpus.

Each hypothesis maps to engine lanes in the build doc; a refusal (e.g. exhibit still over 40 ms beat residual) is a valid outcome for EN-SEP.

### 4.4 Falsification checklist (theory §8)

A gold clip passes the theory only when determinism, binding, **per-stream onset quality**, owner agreement, grid agreement, parsimony, residual safety, reconstruction, relation agreement, and authoring utility hold. Adversarial fixtures in §8 must be represented in EN-GOLD before a stack is declared production-ready.

---

## 5. Hybrid stacks

The winning production stack may mix stages, for example:

- SAM (or another separator) for stems
- **Current librosa meter** on the owner stem with frozen constants
- MFA for syllables on speech
- torchcrepe for pitch-hold / sung vs spoken

**Hybrid rule:** when composing stages, each stage must **beat the previous stage on the class it owns** on the same gold slice; otherwise the previous stage stays.

Formally, for stage *i* with baseline F *B* and challenger F *C* on that stage’s `movable_metric` class slice:

```text
keep challenger  iff  hybrid_keeps(B, C)  iff  C > B  (strict)
```

Stages are applied in pipeline order; there is no averaging of detectors into one tempo or one blended score.

---

## 6. Comparison workflow (later tests)

1. Load gold reference times per class for the clip.
2. Run each `candidate_id` (or hybrid profile) → probe result.
3. If `refused`, record reason; do not impute events.
4. If any run moved frozen meter constants, mark **disqualified** regardless of F.
5. Compute per-class precision, recall, F via `class_f` (harness) or mir_eval (integration).
6. Apply `hybrid_keeps` when merging stages.
7. Emit a table: candidate × class × (P, R, F) plus separation residual where applicable.

Do not run the exhibit movie in automated harness jobs on this Mac unless a test explicitly targets a fixture path. Do not download weights in CI on the 8 GB machine.
