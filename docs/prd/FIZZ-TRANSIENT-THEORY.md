# Fizz Transient Theory

> **Archive notice — 1 November 2026:** `beta-archive`. Alpha reads tempo, meter, bars, and notes from supplied MIDI and does not infer this transient proof. See [MIDI compiler](../alpha/MIDI-COMPILER.md).

**Status:** `beta-archive`; former proof specification for the pulse, grid, and note contract  
**Date:** 30 October 2026  
**Semantic input:** [FIZZRANKED-ENGINE.md](FIZZRANKED-ENGINE.md) — typed tapes or refusal on the media clock  
**Reads with:** [PRD-1](PRD-1-fizz-engine.md), [ARCHETYPE-1](ARCHETYPE-1.md), [ARCHETYPE-2](ARCHETYPE-2.md)  
**Play surface:** [FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md) — standard pulse and bar warp. This file stops at the media clock.

## 0. Claim

FizzEngine does not prove that a clip *is music*. It proves a narrower and testable statement:

> Given immutable transient observations on one media clock, the engine can accept the simplest musical coordinate system that explains those observations within a bounded timing error, or reject every coordinate system and preserve the observations as raw time.

The invention is therefore not onset detection, BPM estimation, or quantization in isolation. Existing tools propose onsets and pulses. Fizz adds a **vetoable proof layer** between those proposals and a ranked note contract.

The proof has five obligations:

1. **Identity:** the observations belong to one exact media encode.
2. **Preservation:** accepting a grid never destroys or rewrites an observation.
3. **Identification:** only the stream capable of carrying meter may choose the meter.
4. **Parsimony:** a more complicated grid must explain materially more evidence.
5. **Playability:** the timing error introduced by the caption must leave room inside the scoring window.

If any obligation fails, the result is not a canonical musical map. It remains a raw `.fizz` tape.

Archetype 1 proves only identity, preservation, deterministic output, and the ability to draw a candidate grid. Its result—594 mixed onsets, 215.33 BPM, subdivision 8—is evidence that an unconstrained one-tape search can return a mathematically neat but musically bad caption. That failure is the first proof test, not an acceptable tempo map.

---

## 1. Definitions

### D1. Canonical media clock

Let a canonical media asset \(M\) have byte hash \(H(M)\), duration \(D\), and clock

\[
\mathcal{T}_M = [0,D)
\]

measured in milliseconds from the first decoded sample. Every event in every stream is expressed on this clock.

Two encodes of the same meme are two clocks unless their canonical hashes match. A perceptual match may request re-analysis; it cannot reuse a ranked contract.

### D2. Raw event and tape

A raw event is

\[
e_i = (t_i,\ \tau_i,\ w_i,\ d_i,\ p_i?)
\]

where:

- \(t_i \in \mathcal{T}_M\) is the detector time;
- \(\tau_i\) is the typed event class;
- \(w_i \in [0,1]\) is confidence;
- \(d_i\) identifies the detector and version;
- \(p_i\) is optional pitch evidence.

A tape \(S_j\) is an ordered point process of raw events belonging to one semantic stream: `bed`, `vocal`, `edit`, or `unclear`. [FizzRanked Engine](FIZZRANKED-ENGINE.md) supplies the semantic handoff: accepted music events map to `bed`, accepted speech nuclei map to the non-owning `vocal`/speech process, and effects remain evidence until a later policy proves an FX tape.

Raw time is evidence. It is immutable.

### D3. Meter owner

A meter owner \(S_o\) is the one tape permitted to propose bar and beat coordinates for a segment. Ordinarily this is `bed`. A periodic vocal may own meter when no bed exists. `edit` and `unclear` never own meter.

Other tapes may agree with, form a rational relation to, or remain independent of the owner's meter. They do not average their event density into it.

### D4. Tempo map

A tempo map \(G\) is an ordered set of piecewise-constant segments

\[
g_m = (a_m,\ b_m,\ q_m,\ \phi_m)
\]

where \(a_m\) is the segment start, \(b_m\) is BPM, \(q_m\) is meter, and \(\phi_m\) is phase.

The map induces a continuous beat-position function \(B_G(t)\). At a segment boundary, BPM may change but beat position may not jump:

\[
\lim_{t \to a_m^-} B_G(t) = B_G(a_m)
\]

except at an explicit discontinuity such as a hard edit approved as a new origin.

### D5. Grid and musical address

For constant BPM \(b\), subdivision \(k\), and phase \(\phi\):

\[
L(b,k) = \frac{60000}{bk}
\]

is the slot length in milliseconds, and

\[
Q(t;b,k,\phi)
= \phi + \operatorname{round}\left(\frac{t-\phi}{L(b,k)}\right)L(b,k)
\]

is the nearest grid time.

The corresponding musical address is the rational beat position

\[
a_i = \frac{n_i}{k}
\]

inside the owning tempo segment. The address is exact. Its wall-clock realization is derived from \(G\).

### D6. Residual and committed time

For event \(e_i\):

\[
r_i = t_i - Q(t_i)
\]

is the performed residual. Given snap strength \(s_i \in [0,1]\), committed target time is

\[
c_i = t_i + s_i\big(Q(t_i)-t_i\big)
    = t_i - s_i r_i
\]

`raw` means \(s_i=0\). Fully `musical` means \(s_i=1\) for accepted events. `ultra` preserves the raw tape and an analytical local-tempo curve, but does not automatically promote every local estimate into \(G\).

The note contract is the tuple

\[
C_i = (e_i,\ G,\ a_i,\ r_i,\ s_i,\ c_i)
\]

plus the versions that produced it.

---

## 2. Invariants

These are architectural requirements, not parameters to tune.

### I1. Raw preservation

For every emitted event, `t_raw` remains byte-for-byte stable across re-snapping. No optimizer updates the detector output in place.

### I2. Reconstruction

Given the canonical tempo map \(G\), address \(a_i\), residual \(r_i\), and strength \(s_i\), the reader must reconstruct both:

\[
Q_i = G(a_i)
\]

and

\[
t_i = Q_i + r_i,\qquad
c_i = Q_i + (1-s_i)r_i
\]

within the file's declared numeric tolerance.

This is the central contract. A future snap implementation may suggest another address, but it cannot silently move an already published target.

### I3. Clock binding

Ranked use requires the `.fizz` media hash and duration to match the served canonical asset. A mismatch invalidates every derived address and committed time.

### I4. Phase continuity

Phase is free at media start and at an accepted discontinuity. It is not independently free per bar. Tempo changes preserve accumulated beat position.

### I5. One owner per segment

Exactly one tape owns meter in a canonical segment, or the segment has no meter. A mixed vote is forbidden.

### I6. Honest refusal

`no_grid`, `independent`, and unsnapped events are valid outputs. The optimizer may not lower its loss by forcing every event into musical coordinates.

---

## 3. What the theory rules out

### Proposition 1. A global mixed-stream onset fit is not identifiable.

**Construction.** Let the bed contain periodic beats at interval \(T_b\). Let speech contain a denser, non-stationary point process with local interval \(T_s(t)\). A loss summed over all events is dominated by the stream with the most observations. Therefore its minimizer tends toward the speech density even when the audible meter is carried by the bed.

**Consequence.** The fitted period may be neither \(T_b\) nor a stable speech period. It is a density-weighted compromise: a tempo nobody performed.

**Rule proved.** Meter is fit from one owning tape. Speech may be compared with that meter only after the meter is frozen.

### Proposition 2. BPM is not uniquely identified by grid coincidence.

If \(k\) is even:

\[
L(b,k) = L(2b,k/2)
\]

so \((b,k)\) and \((2b,k/2)\) generate identical slot locations under the same phase. Likewise, half-time and double-time labels can explain the same point set.

**Consequence.** Minimum snap error cannot by itself distinguish 70 BPM eighths from 140 BPM quarters.

**Rule proved.** Search octave-equivalent candidates as one grid class. Choose the tactus name afterward using meter evidence and a soft naming prior. The 100–135 band names a winning class; it does not create one.

### Proposition 3. Free phase per bar makes the hypothesis unfalsifiable.

For a sufficiently fine subdivision, choosing a new \(\phi_m\) for every short segment can place a gridline arbitrarily close to a local cluster of onsets. Residual error approaches zero as model freedom increases, even when no stable pulse exists.

**Consequence.** Low residual alone is not evidence of meter.

**Rule proved.** Phase is anchored by a beat tracker, searched only inside a bounded neighborhood, and continuous until an accepted discontinuity. Every extra tempo segment pays a complexity toll.

### Proposition 4. Raw timestamps and musical addresses are not interchangeable.

A timestamp identifies where the event occurred. An address identifies the role assigned to it under a chosen grid. Changing \(G\) changes the wall-clock realization of the address while leaving the observation fixed.

**Rule proved.** `.fizz` stores both. Storing only beat indices destroys the performance; storing only milliseconds cannot freeze musical intent.

### Proposition 5. Quantization consumes scoring tolerance.

Let \(W\) be the Exact judgement radius, \(\delta_i = c_i-t_i\) the engine's displacement, and \(\epsilon\) the combined player, calibration, and clock error relative to the observed source event. By the triangle inequality:

\[
|(\text{input}-c_i)|
\le |\epsilon| + |\delta_i|
\]

Therefore a sufficient condition for preserving Exact is

\[
|\delta_i| \le W-\epsilon_{\max}
\]

With provisional \(W=35\) ms, the snap budget cannot also be 35 ms. If the system reserves roughly 20–25 ms for player and device error, the engine receives roughly 10–15 ms.

**Rule proved.** The snap budget is a fraction of the judgement window, and events outside it remain raw. The exact fraction is an empirical product parameter, not a theorem. θ = 12 ms commits a music event to a grid. It is not the localization tolerance for a transcript or a syllable nucleus. That split is in [MVP-SOLUTION.md](../research/MVP-SOLUTION.md).

---

## 4. Canonicalization algorithm

The engine is a sequence of tests. A later test cannot repair a failed earlier obligation.

### Test A. Establish observations

1. Bind the run to \(H(M)\), duration, decode profile, pipeline version, and fixed seed.
2. Emit detector results as immutable raw tapes.
3. Keep detector confidence separate from musical-fit confidence.
4. Run the same pinned profile twice. Inside that pin, canonical serialization of the observation list must match. That is a reproducibility check on one backend, not a proof that another device, weight file, or floating-point kernel would emit the same semantics. The byte-identical boundary for ranked use starts at the deterministic compiler, once the evidence graph and the human correction set are frozen. A media hash alone does not regenerate those semantics.

Failure means there is no reproducible substrate. Stop before tempo search.

### Test B. Choose or reject a meter owner

For each candidate tape, calculate periodic evidence from its tempogram or beat activations. An owner must have:

- sufficient event support across more than one bar;
- a stable peak or tracked tempo path;
- event types permitted to carry meter;
- no stronger contradictory owner.

Prefer `bed` over `vocal` when both are periodic because speech rhythm may synchronize to a bed without defining it.

If no tape clears the ownership test, return `no_grid`. This is a successful result.

### Test C. Fit tactus before subdivision

On owner beat-class events only, fit \(b\) and \(\phi\) with \(k=1\). Use a density-normalized robust loss:

\[
E_{\text{meter}}(b,\phi)
= \frac{\sum_i w_i\,\rho(r_i(b,1,\phi))}
       {\sum_i w_i}
\]

where \(\rho\) is absolute or Huber loss. Normalize by total confidence so event count does not itself become a vote.

Candidates come from the tempogram and beat tracker, plus octave folds. Phase search is bounded around the tracker's proposal.

The output is a meter hypothesis, not yet a note grid.

### Test D. Select a subdivision for each chartable tape

Freeze \(b\) and \(\phi\). For each candidate subdivision \(k\), compute weighted coverage inside snap budget \(\theta\):

\[
C(k)
= \frac{\sum_i w_i\,
    \mathbf{1}\{|r_i(k)| \le \theta\}}
       {\sum_i w_i}
\]

Candidate order encodes the simplicity prior:

1. quarter and binary divisions;
2. triplet divisions;
3. quintuplet and septuplet divisions;
4. explicit `no_grid`.

Let \(C^\*\) be the highest coverage. Choose the first, coarsest \(k\) satisfying:

\[
C(k) \ge C^\*-\Delta_k
\]

where \(\Delta_k\) is the coverage toll for adding complexity. A triplet or quintuplet is accepted only when it explains enough additional events to pay its toll.

This separates units cleanly. Timing error remains milliseconds; model complexity is paid in incremental coverage. A single arbitrary \(\lambda\) does not pretend those quantities have a natural exchange rate.

### Test E. Commit events individually

For each event:

- if \(|r_i| \le \theta\), it may receive address \(a_i\);
- if \(|r_i| > \theta\), preserve it as raw;
- if confidence is below the voting floor, it cannot choose the grid, though it may be described by an already accepted grid;
- high detector confidence increases the cost of moving an event; it does not force a snap.

The resulting segment may be mixed: some events have musical addresses and some honestly do not.

### Test F. Admit a tempo segment only when necessary

Compare one-segment model \(G_1\) against split model \(G_2\). Accept the split only if all conditions hold:

1. robust residual improvement exceeds a predeclared split toll;
2. BPM change exceeds a minimum relative change;
3. accumulated grid displacement over the following bar is material relative to \(W\);
4. both sides have enough support to identify meter;
5. phase remains continuous unless the boundary is an accepted edit.

Per-bar tempo estimates that fail these tests belong in the `ultra` diagnostic curve, not the canonical map.

### Test G. Classify every non-owning tape

Map each event to phase on the owner's beat cycle:

\[
\psi_i = B_G(t_i) \bmod 1
\]

Test whether phases concentrate around:

- one offset on an integer subdivision: `locked`;
- a supported small-integer relation \(p:q\): `polyrhythm`;
- no accepted concentration: `independent`.

The ratio search is finite and declared in the pipeline profile. It does not search arbitrary denominators until something fits.

An independent tape stays on the shared media clock but receives no false relation to the owner's bar.

---

## 5. The proof object in `.fizz`

A canonical file must contain enough evidence to audit every accepted claim.

### Raw evidence

- canonical media hash and duration;
- pipeline and detector versions;
- immutable event time, type, stream, confidence, and detector;
- optional observed pitch in hertz and cents.

### Accepted caption

- meter owner per segment;
- tempo, meter, origin, and continuity boundary;
- candidate family and octave-equivalence choice;
- accepted subdivision per tape;
- rational relation for a non-owning tape, or `independent`;
- residual and snap strength per committed event;
- explicit warnings and rejected hypotheses.

### Reconstruction check

For every committed event, a validator must:

1. derive `t_snap` from tempo map and rational address;
2. recover `t_raw = t_snap + residual`;
3. recover committed time from `snap_strength`;
4. compare all recovered values with stored values inside tolerance;
5. reject the contract if any equality fails.

Schema `1.0.0` does not yet carry the per-event address, residual, or strength. It can prove identity, raw preservation, and deterministic tape generation. Its snapped view is diagnostic only. Schema `1.1` is the first version capable of carrying this proof object and therefore the first candidate for ranked compilation.

---

## 6. What is solved

The theory has resolved these architectural questions:

1. **What is canonical?** Raw observations bound to one media clock.
2. **What is inferred?** A replaceable tempo caption over those observations.
3. **What becomes gameplay?** An explicit note contract, not the detector output.
4. **Who chooses BPM?** One meter-owning stream, never the mixed clip.
5. **How are speech and music combined?** By a relation test after the bed meter is frozen.
6. **How is overfitting prevented?** Bounded phase, octave folding, complexity tolls, null models, and segment admission tests.
7. **How is quantization made auditable?** Store raw time, address, residual, strength, and committed time.
8. **How does difficulty vary without rewriting analysis?** Change selected tapes and snap strengths while retaining one proof object.
9. **What does ultra mean?** More analytical evidence, not permission to create a noisier ranked grid.
10. **What is a valid failure?** `no_grid`, `independent`, or an unsnapped event.

These are deductions from the representation and error budget. They do not depend on a particular detector library.

---

## 7. What remains unproved

The following are empirical hypotheses:

- The semantic engine can isolate and transcribe a meter-owning music tape reliably enough on target clips. HPSS is a historical negative control, not a candidate semantic handoff.
- Speech and sung onsets can be typed with sufficient recall.
- A 10–15 ms snap budget is compatible with detector and browser timing noise.
- The ownership test can distinguish a periodic vocal from a vocal synchronized to a quieter bed.
- Phase concentration can reliably distinguish lock, 3:2, 4:3, 5:4, and coincidence.
- Human arrangers prefer the coarsest accepted subdivision.
- The soft 100–135 BPM prior names meme-speech tactus as humans do.
- Piecewise-constant segments are adequate for the target corpus; true rubato may eventually require warp anchors.

No prose or optimizer proves these. The gold set must. Which fixture proves which claim, and which of them is stem separation, is [BUILD-ENGINE-ALGO.md](BUILD-ENGINE-ALGO.md).

---

## 8. Falsification program

Each gold clip is labeled by a human with:

- raw onset references per stream;
- meter owner or `no_grid`;
- accepted tactus and octave name;
- phase/downbeat;
- subdivision;
- segment boundaries;
- non-owning relation or `independent`;
- events that must remain unsnapped.

The theory passes a clip only when all of the following hold:

1. **Determinism:** two fixed-profile runs serialize identically.
2. **Binding:** changing one media byte invalidates ranked use.
3. **Onset quality:** per-stream precision and recall clear declared targets.
4. **Owner agreement:** engine and label choose the same owner or both choose none.
5. **Grid agreement:** accepted grid is octave-equivalent to the label.
6. **Parsimony:** no finer grid or extra segment is admitted without its required coverage gain.
7. **Residual safety:** every snapped voting event stays within \(\theta\).
8. **Reconstruction:** every contract equality in §5 validates.
9. **Relation agreement:** secondary tapes are classified correctly within the finite ratio menu.
10. **Authoring utility:** a human can produce a chart without redrawing the tape.

Adversarial fixtures must include:

- steady bed plus dense arrhythmic speech;
- speech-only conversation;
- vocal-only chant;
- 70/140 BPM octave ambiguity;
- binary rhythm with one triplet fill;
- genuine 3:2 and accidental near-3:2;
- hard edit with phase reset;
- constant tempo with detector jitter;
- genuine tempo change;
- time-stretched chipmunk audio.

A failure must be assigned to one layer: detection, stream separation, ownership, meter, subdivision, segmentation, relation, or contract serialization. “Bad BPM” is not a sufficient diagnosis.

---

## 9. Immediate proof test

Archetype 1 has already demonstrated the negative case:

```text
mixed tape → unconstrained global search
           → 215.33 BPM / subdivision 8
           → low-level grid fit, bad musical name
```

Archetype 2 originally attempted this correction with an HPSS percussive candidate:

1. derive a candidate owner using the percussive bed rather than all mixed onsets;
2. fit tactus with `k = 1`;
3. fold octave aliases before naming BPM;
4. freeze BPM and phase;
5. choose subdivision in a separate coverage test;
6. retain every original timestamp;
7. show rejected and accepted hypotheses in the lab.

Comparable coverage means coverage inside the legal subdivision menu, at the chosen `k` against the best `k` in that menu. It does not mean matching a finer grid that the menu forbids. Residual for a tactus comparison is `E` at `k = 1` on the same voters. [ARCHETYPE-3](ARCHETYPE-3.md) is that calibration. Archetype 2's item 5, coverage against `k = 8`, is retired.

Archetype 3 completed that historical test as an honest refusal. HPSS did not produce a semantic bed, and the frozen meter rejected its voters. The next positive proof begins with the typed music tape admitted by [FIZZRANKED-ENGINE.md](FIZZRANKED-ENGINE.md), not with another renamed HPSS lane. The same steps and frozen constants apply once that tape exists.

The correction succeeds only if the typed music tape produces a simpler explanation on those terms. If it merely produces a preferred BPM because the prior rewards 100–135, the theory has failed: the prior named the result before the evidence selected the grid.

That is the core proof test. FizzEngine is not correct when it always finds music. It is correct when it can show why a grid is warranted, reconstruct exactly what it changed, and decline to grid the clip when the evidence does not pay for the claim.

---

## 10. Handoff

A true tape can still be unplayable. Uneven bars are a moving interval, and a player cannot entrain to perfect accuracy.

[FIZZRANKED-ALGO.md](FIZZRANKED-ALGO.md) consumes this proof and does not revise it. It names one standard tempo per section and warps each observed bar onto that metronome. The engine file stays the audit. The play clock is a derived map.
