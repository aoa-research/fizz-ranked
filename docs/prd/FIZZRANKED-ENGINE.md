# FizzRanked Engine

> **Archive notice — 1 November 2026:** `beta-archive`. Semantic separation and generated tapes are possible future authoring research, not the current runtime. See [V1 Alpha](../alpha/README.md).

**Status:** `beta-archive`; former proof specification for semantic tape construction  
**Date:** 31 October 2026  
**MVP archetype:** talking foreground over background music  
**Research witness:** [BandIt v2](https://github.com/kwatcharasupat/bandit-v2), descended from the [BandIt architecture](https://github.com/kwatcharasupat/bandit), trained and evaluated in the [Divide and Remaster v3](https://github.com/kwatcharasupat/divide-and-remaster-v3) dialogue/music/effects taxonomy  
**Implementation brief:** [MVP-SOLUTION.md](../research/MVP-SOLUTION.md)  
**Hands off to:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md), then [FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md)

This is the third proof written and the first proof in runtime order:

```text
FIZZRANKED-ENGINE.md
    semantic evidence on media time
              ↓
FIZZ-TRANSIENT-THEORY.md
    owner, grid, relation, or no_grid
              ↓
FIZZRANKED-ALGO.md
    one playable clock and invertible warp
```

---

## 0. Claim

FizzRanked Engine does not prove that a model has recovered the metaphysically true sources of an arbitrary recording. A mono or stereo mixture does not contain a unique semantic decomposition.

It proves a narrower, falsifiable statement:

> Given one canonical media clock, a pinned semantic-separation profile, source-specific temporal transducers, and an archetype policy, the engine can admit typed speech and music evidence whose provenance and timing survive declared tests, or refuse each tape independently. The admitted evidence is sufficient for the downstream grid proof; unresolved spectral activity is not.

For the MVP archetype, the internal semantic state has three source hypotheses:

```text
DX  dialogue
MX  music
FX  effects
```

The product projection has at most two playable tapes:

```text
DX → stressed-syllable tape
MX → beat/downbeat tape
FX → evidence only
```

The proof has six obligations:

1. **Binding:** every stem and event refers to one canonical decoded media clock.
2. **Semantic provenance:** a source label names the model, weights, training taxonomy, and decoder that proposed it.
3. **Typed transcription:** each semantic source is read by a transducer appropriate to that source.
4. **Temporal preservation:** separation cannot silently create another clock; localization uncertainty remains explicit.
5. **Layered falsifiability:** separation, transcription, selection, and product utility are scored separately.
6. **Honest refusal:** an uncertain source or event process produces one tape, no tape, or review—not fabricated rhythm.

BandIt and DnR-v3 supply the missing empirical witness for the first two semantic stages. They do not replace this proof, the grid proof, or the play-clock proof.

---

## 1. Definitions

### D1. Canonical mixture

Let canonical media \(M\) have content hash \(H(M)\), duration \(D\), sample rate \(s\), channel profile \(c\), and media clock

\[
\mathcal T_M=[0,D).
\]

Let the decoded waveform be

\[
x : \mathcal T_M \rightarrow \mathbb R^c.
\]

The decode profile is part of the computation identity. Resampling, channel folding, loudness normalization, and trim behavior are not invisible preprocessing.

### D2. Semantic source hypothesis

The latent semantic sources are dialogue \(d\), music \(m\), and effects \(f\). A real mastered mixture is more honestly written

\[
x = \mathcal M(d,m,f),
\]

where \(\mathcal M\) may include gain, panning, reverberation, ducking, limiting, compression, and encoding artifacts. The simple additive form

\[
x=d+m+f
\]

is a useful fixture, not a universal description of mastered media.

A separator with parameters \(\theta\) estimates

\[
S_\theta(x)
=
(\hat d,\hat m,\hat f).
\]

The hats are essential. These are hypotheses on the same sample clock, not recovered ground truth.

### D3. Supervised separation distribution

A supervised cinematic separation corpus contains tuples

\[
(x,d,m,f) \sim p_{\mathcal D}.
\]

DnR-v3 is the first witness used here. It procedurally constructs dialogue, music, and effects stems, places and masters them, and retains the target stems. It therefore turns a blind inverse problem into an empirical supervised-learning problem on a declared distribution.

Training selects parameters by minimizing expected source loss:

\[
\theta^*
=
\arg\min_\theta
\mathbb E_{(x,d,m,f)\sim p_{\mathcal D}}
\left[
\mathcal L\big(S_\theta(x),(d,m,f)\big)
\right].
\]

This identifies performance relative to \(p_{\mathcal D}\). It does not prove generalization to arbitrary social video.

### D4. BandIt separator witness

BandIt v2 is the first checkpoint witness for \(S_\theta\). Its architecture descends from BandIt, a generalized bandsplit recurrent neural network for cinematic audio source separation.

The names refer to different artifacts:

| Name | CS object | Present during MVP inference? |
|---|---|---|
| DnR-v3 | Supervised dataset generator and benchmark | No |
| BandIt | Model family and original architecture | Only as lineage |
| BandIt v2 | Runnable PyTorch implementation used by this proof | Yes |
| `checkpoint-multi.ckpt` | 446.7 MB trained parameter state | Yes |

The literal separator is therefore:

```text
BandIt v2 source + model configuration + checkpoint-multi.ckpt
```

DnR-v3 does not need to be downloaded onto the inference worker. Its learned information is represented in the checkpoint parameters.

Conceptually:

```text
waveform
→ complex time-frequency representation
→ perceptually motivated frequency bands
→ common encoder with temporal and cross-band context
→ source-specific decoders
→ aligned DX / MX / FX waveforms
```

The common encoder permits the three decoders to reason over one representation of the mixture. The source taxonomy matches the problem: dialogue, music, and effects. BandIt v2 is replaceable. Any challenger must emit the same semantic interface and beat it on the layer it claims to improve.

The official BandIt v2 repository is research code. Its published inference entry point currently moves tensors and the system to `cuda`; the unmodified script therefore expects an NVIDIA CUDA worker. CPU or Apple MPS execution requires a verified wrapper or code change and is a separate execution profile.

### D5. Reconstruction residual

Let \(\mathcal R\) be the declared reconstruction operation for the separator outputs. The diagnostic residual is

\[
\rho(t)
=
x(t)-\mathcal R(\hat d,\hat m,\hat f)(t).
\]

The residual measures unaccounted reconstruction energy. It is not automatically an ambience stem. The Open-Unmix exhibit already showed why: a 0.5% residual produced hundreds of normalized onset peaks.

### D6. Source-specific temporal transducer

A temporal transducer converts one semantic source hypothesis into typed event evidence.

For dialogue:

\[
T_D(\hat d,y)
\rightarrow
E_D,
\]

where \(y\) is an ASR transcript or transcript hypothesis, and \(E_D\) contains speech regions, phone intervals, syllable nuclei, stress, confidence, and uncertainty.

For music:

\[
T_M(\hat m)
\rightarrow
E_M,
\]

where \(E_M\) contains music-active sections, beat activations, beats, downbeats, and confidence.

For effects:

\[
T_F(\hat f)
\rightarrow
E_F,
\]

where a later implementation may contain impact proposals and effect classes. In the MVP policy, \(E_F\) is retained as evidence and cannot become a product tape.

### D7. Evidence claim

An evidence claim is

\[
e_i =
(t_i,t_i^1,g_i,k_i,w_i,u_i,p_i),
\]

where:

- \(t_i\) is the raw media time;
- \(t_i^1\) is an optional end time;
- \(g_i\) is the semantic generator: `dialogue`, `music`, `effects`, `edit`, or `unclear`;
- \(k_i\) is the event kind;
- \(w_i\in[0,1]\) is calibrated confidence;
- \(u_i\) is declared localization uncertainty;
- \(p_i\) is provenance: detector, weights, input stem, parameters, and profile.

The MVP admits these typed kinds:

```text
speech_region
speech_attack
speech_nucleus
music_section
music_beat
music_downbeat
fx_impact
edit_cut
do_not_play
```

A generic `onset` is a low-level observation. It is not a product type.

### D8. Evidence graph

An EvidenceGraph \(\mathcal E\) contains:

- the canonical media and decode binding;
- separator stem hypotheses and diagnostics;
- transducer claims;
- agreement, contradiction, and leakage edges;
- human corrections;
- rejected claims and reason codes.

Simultaneous claims are legal:

```text
31,842 ms
├── 0.91 speech nucleus
├── 0.78 music beat
└── 0.12 edit cut
```

Superposition is represented, not collapsed into a louder-source winner.

### D9. Archetype policy and product projection

An archetype policy \(A\) defines which semantic processes may become product tapes. For MVP:

\[
A=\texttt{talk\_bgm}.
\]

The route may initially be selected explicitly by a creator or fixture. An automated router is not required to prove the first stack.

The MVP projection is

\[
\Pi_A(\mathcal E)
\rightarrow
(S_{speech}?,S_{music}?,r),
\]

where either tape may be absent and \(r\) is one of:

```text
two_tapes
speech_only
music_only
both_refused
review_required
```

### D10. Typed tape

A typed tape is an ordered point process of accepted events from one semantic generator, with immutable raw times and source-specific meaning.

For MVP:

```text
speech tape = accepted speech_nucleus events
music tape  = accepted music_beat and music_downbeat events
```

The music tape is eligible to propose meter. The speech tape is not.

---

## 2. Invariants

### I1. One media clock

Every stem sample, event time, edit cut, and later grid address binds to \(\mathcal T_M\). Resampling changes representation, not event identity. Any measured resampler delay is declared and removed or carried as uncertainty.

### I2. Semantic labels require provenance

No waveform is called `dialogue`, `music`, or `effects` without the separator model, checkpoint hash, source taxonomy, decode profile, backend, and precision profile that proposed the label.

### I3. A stem is not a tape

Separation emits waveforms. Transducers emit event evidence. Policy emits tapes. No stage may skip that order.

```text
stem ≠ event process ≠ playable tape
```

### I4. A generic onset is never promoted by renaming

`librosa.onset` on a music, dialogue, effects, or residual waveform remains generic flux. The source filename does not make the peaks beats, syllables, or impacts.

### I5. Speech never votes for meter

Speech nuclei may later be related to an accepted music grid. They cannot choose the grid. ASR density, word count, and syllable count are absent from the meter voter list.

### I6. Three internal hypotheses, two MVP tapes

The separator may require DX/MX/FX to reduce interference even when the product exposes only speech and music. FX is not fabricated into a lane merely because the separator emitted it.

### I7. Separation quality and transcription quality are distinct

A clean stem passed through the wrong transducer can fail. A distorted stem may still support correct event times. Every failure is assigned to separation, transcription, selection, or verification before another model is blamed.

### I8. Probabilistic perception, deterministic compilation

Model inference may vary across backends and precision modes. Once the evidence graph, quantization rule, human corrections, policy, and verifier are frozen, compilation and serialization are byte-identical.

### I9. Distribution claims are bounded

A score on DnR-v3 proves performance on its test distribution. A score on a synthetic Fizz fixture proves performance on that fixture generator. A human score on the ASU exhibit proves product utility on that excerpt. None is silently promoted to arbitrary Internet media.

### I10. Honest independent refusal

Speech and music accept or refuse independently. A valid speech tape may ship beside `no_grid`. A valid music tape may ship when speech alignment fails. Neither tape exists merely to satisfy a two-lane layout.

---

## 3. What the theory rules out

### Proposition 1. Semantic separation is not identifiable from the mixture alone.

**Construction.** In the additive fixture, let

\[
x=d+m+f.
\]

For any nonzero waveform \(h\) of compatible length,

\[
x=(d+h)+(m-h)+f.
\]

Both decompositions reconstruct the same mixture. The waveform alone cannot declare which allocation is semantically true.

**Consequence.** No hash, deterministic package, or spectral rule proves source identity from one arbitrary mixture.

**Rule proved.** Semantic separation requires prior information: supervised examples, model structure, prompts, visual evidence, known references, or human correction. The proof object records which prior was used.

### Proposition 2. DnR-v3 converts an unobservable target into a supervised empirical target.

**Construction.** DnR-v3 creates tuples whose source components remain available after mixing. Each separator output can therefore be compared with its corresponding target.

**Consequence.** Dialogue/music/effects separation becomes measurable on held-out tuples instead of being judged only by listening to an unknown real mixture.

**Boundary.** The result is empirical generalization under \(p_{\mathcal D}\), not mathematical recovery for every \(x\).

**Rule proved.** DnR-v3 is the training and test witness. It is not a runtime source of truth.

### Proposition 3. A taxonomy mismatch cannot be repaired by downstream naming.

HPSS partitions energy by harmonic versus percussive structure. Open-Unmix estimates singing vocals, drums, bass, and other musical stems. Neither partition is equivalent to dialogue, music, and effects.

Speech has harmonic vowels and percussive consonants. Music has harmonic tones and percussive attacks. Spoken dialogue is not the singing-vocal class.

**Consequence.** Calling HPSS harmonic output `vocal` and percussive output `bed` does not create semantic sources.

**Rule proved.** The separator's training taxonomy must contain the semantic distinction the product intends to use. BandIt is the first witness here because its output ontology matches DX/MX/FX.

### Proposition 4. Separation is necessary for this MVP and insufficient for a tape.

The exhibit produced approximately 537–606 generic onset peaks on every Open-Unmix layer, including 606 peaks on a residual containing about 0.5% of mix energy.

**Construction.** A peak picker whose threshold is normalized to its input can promote leakage in a quiet stem to locally significant peaks.

**Consequence.** Better source allocation does not type events. `onset(music.wav)` is not a beat sequence; `onset(dialogue.wav)` is not a syllable sequence.

**Rule proved.** Every semantic stem requires a source-specific temporal transducer and playability selector.

### Proposition 5. Source-specific transcription reduces the hypothesis class.

On dialogue, transcript and phonetic constraints restrict candidates to speech regions, phones, syllables, and nuclei. On music, beat tracking restricts candidates to a temporally coherent pulse and its downbeat structure.

**Consequence.** The music transducer does not explain every consonant, and the speech transducer does not explain every drum hit.

**Rule proved.** Attribution precedes transcription. Cross-source density cannot choose another source's event process.

### Proposition 6. A shared output clock is not the same as exact localization.

BandIt emits source estimates with the duration and sample coordinate of the input profile. Therefore a decoded output sample has a declared map back to media time.

Separation may still smear, suppress, or leak an attack. A word boundary or beat can remain uncertain inside that coordinate system.

**Rule proved.** The separator preserves the coordinate system; the transducer declares localization uncertainty. The downstream 12 ms snap budget does not retroactively make the observation 12 ms accurate.

### Proposition 7. The two-tape MVP is a legal projection of a three-source hypothesis.

Let the internal state be \((\hat d,\hat m,\hat f)\). Define

\[
\Pi_{talk\_bgm}(\hat d,\hat m,\hat f)
=
(T_D(\hat d),T_M(\hat m)).
\]

Omitting \(T_F(\hat f)\) from the product does not merge FX into the other tapes or deny its existence. It means the current archetype has no proved FX-to-game transducer.

**Rule proved.** Internal source cardinality and playable lane cardinality are independent architectural choices.

### Proposition 8. An unlabelled real clip cannot score its own separation.

The ASU exhibit has no original dialogue, music, and effects stems. SI-SDR or source reconstruction accuracy against unknown targets cannot be computed.

**Consequence.** A clean-sounding ASU stem is not an objective separation proof.

**Rule proved.** Use three complementary witnesses:

1. DnR-v3 held-out tuples for objective source tests;
2. a rights-clean synthetic ASU-like twin for exact Fizz-domain source and event tests;
3. human marks on the real ASU excerpt for authoring utility.

### Proposition 9. Refusal is required under distribution shift.

DnR-v3 approximates cinematic mixtures. Social video may contain aggressive limiting, music with vocals, phone reverberation, time stretching, jump cuts, and platform codecs outside that distribution.

**Consequence.** A separator can be confident and wrong on target media.

**Rule proved.** Acceptance requires downstream consistency and explicit domain tests. Low evidence yields `speech_only`, `music_only`, `both_refused`, or review—not forced two-tape output.

---

## 4. Canonicalization algorithm

The engine is a sequence of tests. A later stage cannot repair an earlier semantic failure by finding a prettier grid.

### Test A. Bind media, decode, and archetype

1. Bind to media hash, duration, decode profile, sample rate, channel policy, pipeline version, and seed.
2. Select or record the archetype policy. MVP may use explicit `talk_bgm` selection.
3. Record all model and checkpoint hashes before inference.
4. Refuse ranked compilation if the served media does not match the evidence binding.

### Test B. Produce semantic source hypotheses

Run BandIt on the canonical decode:

\[
(\hat d,\hat m,\hat f)=S_\theta(x).
\]

Record:

- source waveforms or content-addressed ephemeral references;
- output duration and sample rate;
- energy and absolute activity by source;
- reconstruction residual under the declared reconstruction operation;
- stem overlap statistics;
- inference backend and precision.

Duration or sample-coordinate mismatch is a failed run, not a low-confidence tape.

### Test C. Probe semantic leakage

Apply diagnostics that do not themselves create product events:

- VAD and ASR activity on DX and MX;
- beat activation on the mixture, DX, and MX;
- absolute-gate activity rather than a quiet stem's self-normalized gate;
- transcript agreement between mixture and DX;
- matched speech content appearing in MX;
- rhythmic energy remaining in DX.

These produce leakage edges and warnings in \(\mathcal E\). They do not relabel a source by majority vote.

### Test D. Transcribe dialogue

1. Run ASR on the mixture and DX.
2. Merge agreement or retain dissent with provenance.
3. Align accepted words or phones to DX.
4. Derive syllable and lexical-stress hypotheses.
5. Locate an acoustic vowel nucleus inside the declared alignment search window.
6. Emit `speech_nucleus`; optionally retain `speech_attack` as non-playable evidence.
7. Refuse a word when alignment, acoustic support, or confidence fails.

Whisper word starts are comparison evidence. They are not the playable speech tape.

### Test E. Transcribe music

1. Segment MX by absolute activity and edit boundaries.
2. Run the same beat/downbeat model on MX and the mixture.
3. Compare tempo after octave folding, phase, section support, and confidence.
4. Remove or downweight intervals carrying declared speech leakage.
5. Emit typed `music_beat` and `music_downbeat` claims.
6. Hand only accepted music claims to Fizz Transient Theory.

A generic onset envelope may be retained as a negative-control observation. It cannot become the music tape.

### Test F. Project the MVP tapes

Under `talk_bgm`:

- `speech_nucleus` may enter \(S_{speech}\);
- `music_beat` and `music_downbeat` may enter \(S_{music}\);
- `speech_attack` remains raw evidence;
- `fx_impact` remains evidence only;
- unresolved or generic onsets cannot enter either tape;
- speech events are marked ineligible to own meter.

Apply playability selection after typing. Easy may retain stressed nuclei and downbeats; later arrangements may select more events from the same evidence. Difficulty does not rewrite the semantic claim.

### Test G. Compile or refuse each tape

Possible results:

| Speech | Music | Result |
|---|---|---|
| accept | accept | `two_tapes` |
| accept | refuse | `speech_only` |
| refuse | accept | `music_only` |
| refuse | refuse | `both_refused` |
| unresolved contradiction | any | `review_required` |

The result states what the evidence supports. It does not optimize for lane count.

### Test H. Cross the deterministic boundary

Canonicalize:

- integer media timestamps;
- declared uncertainty units;
- stable event ordering;
- quantized confidence;
- model and profile identifiers;
- human correction set;
- accepted and rejected reason codes.

Hash the evidence graph. Given this graph and one compiler policy, two compiles must serialize identically. A detector rerun on another backend is a new perception run unless it satisfies the declared semantic tolerance and produces the same canonical graph.

### Test I. Hand music to the grid proof

Only \(S_{music}\) may propose meter in this archetype. Fizz Transient Theory may:

- accept a meter owner and grid;
- retain accepted music events that do not snap;
- return `no_grid` while the speech tape remains valid.

The engine proof ends at typed tapes. It cannot lower a separation or transcription loss by changing the grid constants.

---

## 5. The proof object

Until `.fizz` carries the complete EvidenceGraph, the perception proof may live in a content-addressed sidecar. The ranked edition binds its hash.

Minimum shape:

```yaml
evidence_version: fizz.evidence.v1

media:
  content_hash: sha256
  duration_ms: integer
  decode_profile: string
  sample_rate: integer
  channels: integer

archetype:
  id: talk_bgm
  selected_by: fixture | creator | router
  router_version: string | null

separator:
  family: bandit
  implementation: string
  checkpoint_hash: sha256
  training_taxonomy: dnr_v3_dx_mx_fx
  backend: cpu | cuda | mps
  precision: string
  seed: integer
  sources:
    - { id: dx, kind: dialogue, artifact_hash: sha256, duration_ms: integer }
    - { id: mx, kind: music, artifact_hash: sha256, duration_ms: integer }
    - { id: fx, kind: effects, artifact_hash: sha256, duration_ms: integer }
  diagnostics:
    residual_energy: number
    warnings: [string]

transducers:
  speech:
    asr_profiles: [string]
    aligner_profile: string
    stress_profile: string
    nucleus_search_ms: integer
  music:
    beat_profile: string
    activity_profile: string

events:
  - id: string
    t_ms: integer
    t1_ms: integer | null
    generator: dialogue | music | effects | edit | unclear
    kind: string
    confidence_q: integer  # 0..10000
    uncertainty_ms: integer
    source_id: dx | mx | fx | mix | picture
    detector: string
    playable: boolean
    meter_eligible: boolean

contradictions:
  - { left: event_id, right: event_id, kind: leakage | timing | type }

corrections:
  set_hash: sha256
  count: integer

compile:
  policy_version: string
  result: two_tapes | speech_only | music_only | both_refused | review_required
  speech_tape_event_ids: [string]
  music_tape_event_ids: [string]
  rejected: [{ event_id: string, reason: string }]

self_hash: sha256
```

The proof object does not need to embed reusable source audio. It binds ephemeral or separately governed artifacts by hash and records the claims derived from them.

The computation identity binds:

```text
media hash
decode profile
pipeline graph
model code and weight hashes
parameters and seed
backend and precision
canonicalization version
evidence graph
human correction set
compiler policy
verifier version
```

---

## 6. Three scorecards

One blended accuracy cannot choose this stack.

### Source scorecard

Where ground-truth stems exist:

- dialogue, music, and effects separation metrics per source;
- cross-source leakage;
- reconstruction residual;
- performance by language and mixture condition;
- performance after Fizz-domain transformations.

On an unlabelled real clip:

- activity and overlap;
- speech evidence in MX;
- rhythmic evidence in DX;
- transcript and beat consistency;
- human listening diagnostics.

No source-reference metric is invented when the reference stem does not exist.

### Event scorecard

- beat and downbeat precision, recall, and F1 at declared windows;
- speech-nucleus precision, recall, and F1;
- stressed-syllable selection accuracy;
- false events caused by leakage;
- cross-tape duplicate rate;
- uncertainty calibration;
- correct tape refusal.

### Product scorecard

- fraction of generated events a human keeps;
- correction time per 30 seconds;
- local edit versus total redraw;
- fraction of target-archetype clips that ship two tapes;
- human judgement that the tapes feel connected to the media;
- player performance and preference after a runtime exists.

Authoring utility is the terminal metric. Source quality is useful only insofar as it enables typed, playable evidence.

---

## 7. What is solved

This theory resolves these architectural questions:

1. **What is DnR-v3?** A supervised generator and benchmark for a declared DX/MX/FX distribution, not a runtime component.
2. **What is BandIt?** A replaceable learned semantic separator and the first witness for the DX/MX/FX interface.
3. **Why did HPSS fail?** Its harmonic/percussive taxonomy did not express the product's semantic sources.
4. **Why did Open-Unmix fail?** Its singing-vocal/drums/bass/other taxonomy addressed music production, and generic peak picking still failed after separation.
5. **What is the missing stage after separation?** Source-specific temporal transcription, followed by playability selection.
6. **Why three stems for a two-tape product?** FX is an interference sink and future evidence class even when it is not playable.
7. **What may choose meter?** Accepted music beats only. Speech never votes.
8. **What does determinism begin?** At the frozen, canonical evidence graph and compiler policy—not at an abstract media hash.
9. **What counts as proof on a real clip?** Downstream consistency and human-gold utility, paired with objective source tests on data where stems exist.
10. **What is a valid failure?** One tape, no tapes, or review. Two lanes are never fabricated.

---

## 8. What remains unproved

These are empirical hypotheses:

- BandIt v2 trained on DnR-v3 improves event transcription on talking-head social video.
- DnR-v3's cinematic distribution transfers through platform compression, ducking, jump cuts, phone reverberation, and time-stretched music.
- Dialogue containing expressive speech, shouting, laughter, and interruptions aligns well enough for playable nuclei.
- Music containing singing remains in MX rather than leaking into dialogue.
- Beat tracking on separated quiet BGM is more stable than on the mixture.
- Mixture ASR plus DX alignment outperforms either path alone.
- Localization uncertainty plus later grid, warp, renderer, device, and player error fits the full timing budget.
- Human authors retain enough generated events to justify automatic compilation.
- The proposed target-archetype gate is reachable without fine-tuning.
- Fine-tuning on a FizzMix generator improves the failing layer without sacrificing source generality.

No architecture argument proves these. The experiment program must.

---

## 9. Falsification program

### Witness 1. DnR-v3 held-out tuples

Use a bounded test subset with known DX/MX/FX targets. Measure source performance and run the same downstream transducers. This tests the public model inside its declared taxonomy.

### Witness 2. Synthetic ASU twin

Construct a rights-clean fixture:

```text
expressive speech
+ quiet background music
+ sparse hallway effects
+ ducking, room response, limiting, and codec simulation
```

Retain stems, transcript, phone and syllable times, beat grid, and effect placements. This tests the Fizz archetype with exact targets.

### Witness 3. Real ASU excerpt

A human marks 30–60 seconds:

- speech regions;
- desired stressed nuclei;
- audible music sections;
- beats and downbeats where perceptible;
- events that must not become notes.

This tests authoring utility. It does not invent source-reference metrics.

### Separator/transducer ablation

Run the same excerpt and the same downstream transducers after:

```text
mixture only
HPSS
Open-Unmix
BandIt v2
pinned cinematic challenger
```

Also run generic onset picking on every stem as the required negative control.

### Pass conditions

The theory survives the first archetype only if:

1. BandIt improves at least one downstream source-specific event score without materially degrading the other.
2. The improvement is not reproduced by merely renaming HPSS or Open-Unmix outputs.
3. Beat transcription on MX beats generic onset picking on MX.
4. Phonetic nucleus localization on DX beats ASR word starts as a speech tape.
5. Speech never enters the meter voter list.
6. Bad music sections refuse without deleting a valid speech tape.
7. Bad speech alignment refuses without deleting a valid music tape.
8. Every accepted and rejected claim audits to its model, stem, and media time.
9. Two compiles of one frozen evidence graph and policy match bytes.
10. A human can edit the accepted tape locally rather than redraw it.

### Layer diagnosis

Every miss receives one primary diagnosis:

```text
route
decode
separation
semantic leakage
speech recognition
phone alignment
nucleus localization
beat transcription
playability selection
grid verification
serialization
```

“The AI was wrong” and “bad BPM” are not diagnoses.

---

## 10. Immediate proof test

The existing exhibit is the negative witness:

```text
HPSS
→ 586 percussive events
→ 604 harmonic events
→ neither is a semantic performance
→ beat residual 116.5 ms
→ no_grid
```

The Open-Unmix rerun is the second negative witness:

```text
song-stem taxonomy
→ speech mostly enters vocals
→ music/drum stems remain weak or contaminated
→ approximately 550 generic peaks on every layer
→ separation + peak pick is not tape
```

The positive test is:

```text
canonical ASU excerpt
→ BandIt v2 / DnR-v3 profile
→ DX / MX / FX hypotheses
→ speech nuclei from DX
→ beats and downbeats from MX
→ two typed tapes, one typed tape, or honest refusal
→ music tape alone faces the frozen grid proof
```

The expected result is a hypothesis, not a conclusion: BandIt improves semantic allocation; source-specific transducers turn that improvement into recognizable performances. The proof passes only after the three witnesses and scorecards agree.

---

## 11. Runtime placement and demo economics

### Offline compiler, not real-time service

BandIt v2 is an asynchronous stage of the offline compiler:

```text
upload accepted
→ compilation job queued
→ canonical audio sent to GPU worker
→ BandIt v2 emits DX / MX / FX
→ downstream transducers run
→ evidence graph returned
→ worker stops
```

No player waits on BandIt. The live runtime consumes a frozen edition and never loads the model. The first research pass has no latency service-level objective; a compilation taking seconds or several minutes is acceptable.

### First proof environment

The first proof should use one disposable NVIDIA GPU session:

```text
one RunPod-style pod or equivalent
→ clone the pinned worker
→ cache checkpoint-multi.ckpt
→ upload the ASU excerpt and synthetic twin
→ run the batch
→ download stems and manifest
→ stop the pod
```

This is simpler than building an API before the model has passed its experiment.

Planning hardware:

| Resource | Proof profile |
|---|---|
| GPU | NVIDIA CUDA, 4 GB VRAM planning floor, 8 GB comfortable |
| Host RAM | 16 GB recommended |
| Disk | 5–10 GB for environment, one 446.7 MB checkpoint, inputs, and stems |
| Precision | Mixed precision when parity is verified |
| Batch | One clip or small batch; chunked inference |

The official v2 project does not publish a full memory benchmark. The floor above is a deployment estimate, not a theorem. The execution manifest records observed peak RAM, peak VRAM, chunk size, and runtime on the first run.

The current 8 GB M2 is not the canonical separator worker. Its memory is shared with macOS, the official inference script assumes CUDA, and MPS parity is not established. It remains useful for contracts, scorecards, listening, and sequential downstream probes after the stems return.

### Deployment choices

| Surface | Use now? | Reason |
|---|---|---|
| Manual on-demand GPU pod | **Yes, first proof** | Lowest engineering cost; start, run a batch, stop |
| Modal scale-to-zero function | **Yes, when wired into the app** | Per-second billing, no idle charge, simple queued job |
| RunPod Serverless worker | Good alternative | Per-second scale-to-zero container worker |
| Hugging Face Space | Only for a public demo UI | Custom container still required; billed while Starting/Running |
| Hugging Face Inference Endpoint | Not initially | Dedicated endpoint and custom image are more service than the experiment needs |
| Always-on GPU server | No | Idle spend with no latency requirement |
| M2 8 GB production worker | No | Unverified MPS path and marginal unified memory |

Hugging Face does not provide a ready-made BandIt v2 Transformers pipeline. A Space or Endpoint would still run our custom container and checkpoint. Hugging Face may host a later demo interface; it is not a necessary model dependency.

### Cost model

For one compilation job:

\[
C_{job}
=
t_{gpu}p_{gpu}
+t_{cpu}p_{cpu}
+C_{storage}
+C_{egress}.
\]

Current planning prices on 31 October 2026:

- [Modal](https://modal.com/pricing): L4 about $0.80/hour, A10 about $1.10/hour, billed per second; the Starter plan advertises $30/month of free compute.
- [RunPod](https://www.runpod.io/pricing): serverless 24 GB class about $0.69–$1.10/hour depending GPU, billed per second; an on-demand pod is also suitable for the manual proof.
- [Hugging Face Spaces](https://huggingface.co/docs/hub/en/spaces-gpus): T4 $0.40/hour and L4 $0.80/hour, billed by the minute while Starting or Running.

The 446.7 MB checkpoint is cached between jobs. At low volume, cold start, image loading, and researcher debugging dominate the forward-pass cost.

Budget assumptions, not measured results:

| Scope | Planning budget |
|---|---:|
| One 105-second clip after the image is warm | less than $0.10 |
| One cold compilation including model load | $0.05–$0.50 |
| Ten short clips in one warm batch | less than $2 |
| First demo including setup mistakes and reruns | $10–$25 |
| One manually rented GPU hour | approximately $0.40–$1.10 |

The compute price is not a reason to train or optimize prematurely. Engineering time, gold annotation, and deciding whether the tapes are good are the expensive parts.

### App-era execution profile

If Stack A passes, package one scale-to-zero job that runs models sequentially:

```text
BandIt v2
→ unload separator
→ speech ASR/alignment
→ unload speech model
→ music beat tracker
→ canonicalize evidence
→ upload evidence and governed stem artifacts
→ worker exits
```

Sequential execution minimizes memory and is correct for low throughput. Concurrency, warm pools, batching, and latency optimization wait for measured demand.

---

## 12. Upgrade path without changing the proof

The semantic interface stays fixed while its witness improves.

### Stack A. Public pretrained MVP

```text
BandIt v2
├── DX → ASR + alignment + stress + nucleus
├── MX → activity + beat/downbeat model
└── FX → evidence only
```

No custom training. This is the immediate proof stack.

### Stack B. Reference-assisted music

When lawful reference access exists:

```text
fingerprint soundtrack
→ align clean reference to the media clock
→ derive music grid from the reference
```

BandIt remains the fallback. The reference is another evidence prior, not permission to skip provenance or rights.

### Stack C. Fizz-domain fine-tune

Use failures from Stack A to build FizzMix with exact stems and events:

- talking over quiet BGM;
- ducking and limiting;
- platform codecs;
- phone and room response;
- jump cuts;
- sped and pitched music;
- music containing singing;
- sparse physical effects.

Fine-tune the separator or small temporal heads only when the layer scorecard identifies the failure.

### Stack D. Joint semantic tape model

A later common encoder may support source decoders and event heads together:

\[
\mathcal L
=
\lambda_{sep}\mathcal L_{sep}
+\lambda_D\mathcal L_{nucleus}
+\lambda_M\mathcal L_{beat}
+\lambda_F\mathcal L_{impact}
+\lambda_L\mathcal L_{leak}.
\]

The objective then values source reconstruction and gameplay evidence. It still emits the same EvidenceGraph and faces the same compiler.

### Stack E. Audiovisual semantic separation

Faces, mouth motion, scene action, and edit structure may condition source assignment and event salience. Visual evidence adds another prior to Proposition 1's underdetermined problem. It does not create a second media clock or bypass the same scorecards.

---

## 13. Handoff

FizzRanked Engine finishes when it can emit or refuse typed semantic tapes on media time:

```text
canonical media
→ semantic source hypotheses
→ source-specific temporal evidence
→ archetype projection
→ typed tapes or refusal
```

[FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md) begins only then. It asks whether an accepted music tape may own a grid and how non-owning tapes relate to it. It does not rerun separation or transcription.

[FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md) begins after the grid proof. It creates one invertible play clock and never revises the semantic evidence.

The complete chain is:

```text
DnR-v3             supervised semantic witness
BandIt              source-separation witness
FizzRanked Engine   typed evidence proof
Fizz Transient      grid proof
FizzRanked Algo     play-clock proof
Live runtime        judgement on the frozen edition
```

DnR-v3 and BandIt were the missing empirical bridge. The Fizz invention remains the proof-carrying conversion from semantic media evidence into auditable temporal game authorship.

---

*End of document.*
