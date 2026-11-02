# FizzRanked Algo

> **Archive notice — 1 November 2026:** `beta-archive`. Alpha does not standardize or warp media time; it applies one constant MIDI-to-video offset. See [V1 Alpha](../alpha/MVP-V1-ALPHA.md).

**Status:** `beta-archive`; former proof specification for the play surface  
**Date:** 30 October 2026  
**Builds on:** [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md)  
**Proof chain:** [FIZZRANKED-ENGINE.md](FIZZRANKED-ENGINE.md) → [FIZZ-TRANSIENT-THEORY.md](FIZZ-TRANSIENT-THEORY.md) → this play-clock proof  
**Reads with:** [PRD-1](PRD-1-fizz-engine.md), [THEORY_MVP_RESEARCH_SPEC.md](../../THEORY_MVP_RESEARCH_SPEC.md) §8–§9

## 0. Claim

FizzEngine returns a proof on the media clock. That proof can be true and still be unplayable. A ranked chart needs a pulse a person can entrain to, for long enough to read, with the picture and the targets on that same pulse.

FizzRanked Algo is the proof that such a play clock exists.

> Given observed downbeats and immutable tapes, name one standard tempo per section. Change the speed of each bar only as far as that arrangement's accuracy budget requires. Apply that one warp to picture, audio, targets, and every tape. Leave the engine file unchanged. Judge the player on the resulting clock.

The audio is not a remix. Speed change is a correction. If the original bars are already steady enough for the difficulty, the correction is zero and the upload plays as it was. Easy asks for a steadier clock and a shallower ratio, so it may need more correction. Hard asks the player to meet the performance, so it stays closer to the original audio.

There are two different corrections:

1. **Macro warp:** stretch or compress whole bars so every admitted bar has one duration.
2. **Micro warp:** optionally bend time inside a bar so selected transients meet exact subdivisions.

The first has a unique affine solution once the standard tempo is chosen. The second is not a list of independently snapped timestamps. It must be one monotone function. Some desired snaps are mutually impossible and must be refused.

The engine vetoes a grid the evidence cannot pay for. The algo vetoes a standardization the media cannot survive. A section that fails either the bar-scale budget or the within-bar slope budget stays off the ranked clock.

---

## 1. The handoff

The theory stops at a note contract on media time \(t\): raw stamps, a tempo caption \(G\), residuals, snap strengths. Ranked play does not use that clock as the judgement clock.

Three clocks stay distinct.

| Clock | What is uniform | Who owns it |
|---|---|---|
| Media \(t\) | The canonical encode | FizzEngine. Immutable |
| Engine beat \(B_G(t)\) | A caption that may change BPM | FizzEngine. A hypothesis |
| Play \(\tau\) | One standard BPM per section | FizzRanked Algo. The game |

The play warp \(W\) sends media time to play time. The game shows the frame and the sample at \(W^{-1}(\tau)\) while the player acts at \(\tau\). Targets are the images \(W(t_i)\) of engine events; selected warp anchors have images exactly on rational positions of the standard grid. Inputs are stamped in \(\tau\).

A snap that moves only the target, and leaves the video on \(t\), puts the groove and the judgement on different clocks. The algo warps the video with the chart. One function of time carries every stream, because the picture has only one timeline.

Arrangements of one challenge share the engine tape, the section cuts, and the attractor tempo \(b^\*\). They do not share a warp. Each arrangement carries its own correction strength, its own play map, and its own leaderboard. Two players on the same arrangement hear the same audio. Easy and hard do not.

---

## 2. Definitions

### D1. Observed bars

Let the engine supply downbeat times on the media clock

\[
d_0 < d_1 < \cdots < d_M
\]

These are observations, taken from the meter owner. They are not the equal ticks of a frozen caption. Bar \(m\) occupies \([d_m, d_{m+1})\) and has media duration

\[
\Delta_m = d_{m+1} - d_m > 0
\]

With \(N\) beats in the bar, the bar's performed tempo is

\[
b_m = \frac{N \cdot 60000}{\Delta_m}
\]

\(b_m\) is allowed to wander. That wander is what the play surface will absorb.

### D2. Standard section

A section is a run of bars \(m \in [m_0, m_1)\) placed on one play tempo \(b^\*\) and one meter. Its play-bar duration is constant:

\[
\Delta^\* = \frac{N \cdot 60000}{b^\*}
\]

Play time of downbeat \(m\) inside the section is

\[
\tau_m = \tau_{m_0} + (m - m_0)\,\Delta^\*
\]

### D3. Macro warp

For \(t \in [d_m, d_{m+1})\),

\[
u = \frac{t - d_m}{\Delta_m} \in [0,1)
\]

\[
W_0(t) = \tau_m + u\,\Delta^\*
\]

The scale of the bar is

\[
\alpha_m = \frac{\Delta^\*}{\Delta_m} = \frac{b_m}{b^\*}
\]

\(\alpha_m > 1\) lengthens the bar in play time. The source must be slowed. \(\alpha_m < 1\) shortens it. The source must be sped up. The playback rate of the source inside the bar is

\[
r_m = \frac{1}{\alpha_m} = \frac{b^\*}{b_m}
\]

\(W_0\) is continuous, strictly increasing, and sends every observed downbeat to a metronome downbeat:

\[
W_0(d_m) = \tau_m
\]

Within the bar it preserves fraction. An event halfway through the performed bar lands halfway through the standard bar.

### D4. Deformation

The deformation of a bar is the absolute log-scale

\[
\psi_m = \left|\log \alpha_m\right| = \left|\log \frac{b_m}{b^\*}\right|
\]

Log-scale treats stretch and compression symmetrically: doubling and halving cost the same. A linear BPM error does not.

Section deformation, weighted by bar confidence \(\mu_m > 0\), is

\[
\Psi(b^\*) = \sum_m \mu_m \left|\log \frac{b_m}{b^\*}\right|
\]

### D4b. Correction strength

Let \(\varphi \in [0,1]\) be the fraction of the full bar correction an arrangement actually applies:

\[
\alpha_m(\varphi) = \left(\frac{\Delta^\*}{\Delta_m}\right)^{\varphi}
     = \left(\frac{b_m}{b^\*}\right)^{\varphi}
\]

\(\varphi = 0\) leaves the bar at its original length. Playback rate is 1. \(\varphi = 1\) is the full metronome, and it is the maximum correction, not the default.

The play duration of the bar is \(\Delta_m \cdot \alpha_m(\varphi)\). The tempo error that remains, relative to \(b^\*\), is

\[
\left|\log \frac{b_m}{b^\*}\right|(1-\varphi)
\]

An arrangement declares an accuracy tolerance \(\varepsilon \ge 0\), in the same log-tempo units. The smallest legal correction is

\[
\varphi^\*
= \max_m \left(1 - \frac{\varepsilon}{\left|\log (b_m/b^\*)\right|}\right)_+
\]

with the positive-part taken per bar, and \(\varphi^\* = 0\) when every bar is already inside \(\varepsilon\).

That is the accuracy rule. Raise \(\varphi\) until the remaining wander fits the difficulty. Do not raise it further. A harder arrangement has a larger \(\varepsilon\), so \(\varphi^\*\) falls and the audio moves back toward the upload. Easy may also cap ratio depth, for example at 2:3. That cap is a meta choice about which relations become notes. It is not a second speed.

### D5. Warp anchors

Inside bar \(m\), normalize an engine event and its desired standard-grid position:

\[
x_j = \frac{t_j-d_m}{\Delta_m},
\qquad
y_j = \frac{g_j-\tau_m}{\Delta^\*}
\]

Both lie in \([0,1]\). A warp anchor is the requested equality

\[
h_m(x_j)=y_j
\]

for a single within-bar map \(h_m:[0,1]\to[0,1]\). Every bar includes boundary anchors \((0,0)\) and \((1,1)\).

An anchor set is **order-feasible** only when

\[
x_j < x_{j+1}
\quad\Longrightarrow\quad
y_j < y_{j+1}.
\]

Two distinct source times cannot be pinned to the same play time by an invertible warp. Such candidates must be grouped as one chord anchor, assigned distinct targets, or refused.

### D6. Full play warp

The final warp on bar \(m\) is

\[
W(t)
= \tau_m
+ \Delta^\*\,h_m\!\left(\frac{t-d_m}{\Delta_m}\right).
\]

The macro-only case is \(h_m(x)=x\), giving \(W=W_0\).

For a piecewise-linear \(h_m\), the slope between adjacent anchors is

\[
q_j
= \frac{y_{j+1}-y_j}{x_{j+1}-x_j},
\]

so the media-to-play slope and source playback rate are

\[
\frac{dW}{dt} = \alpha_m q_j,
\qquad
\frac{dt}{d\tau} = \frac{1}{\alpha_m q_j}.
\]

The declared warp budget bounds the full slope:

\[
\gamma_{\min}
\le \alpha_m q_j
\le \gamma_{\max}.
\]

Positive bounded slope proves continuity, strict order, and invertibility. It also turns “sounds too stretched” into a falsifiable constraint.

For an ordered feasible knot path \(K\), define micro-warp score

\[
\begin{aligned}
A(K)
={}& \sum_{j\in K_{\mathrm{event}}} v_j \\
&- \lambda_{\mathrm{rate}}
   \sum_j (x_{j+1}-x_j)|\log q_j| \\
&- \lambda_{\mathrm{corner}}
   \sum_j |\log q_j-\log q_{j-1}| \\
&- \lambda_{\mathrm{knot}}|K_{\mathrm{event}}|.
\end{aligned}
\]

The first term rewards salient exact alignments. The second charges for departure from the macro-affine map. The third charges abrupt rate changes. The fourth prevents a cloud of weak events from becoming a dense control surface.

The boundary-only path \(K_0=\{(0,0),(1,1)\}\) has score zero by definition. A micro warp is accepted only when \(A(K)>0\). Thus macro-only play is the null model, not a failure.

### D7. Play contract

For every engine event, committed play time is

\[
c_i = W(t_i).
\]

For an accepted anchor, \(c_i=g_i\). For a non-anchor, \(c_i\) remains wherever the shared warp places the heard transient. The chart may use that off-grid time or omit the event; it may not move the target independently of the media.

The contract stores the engine hash, section tempo, bar boundaries, ordered warp knots, slope policy, renderer policy, and committed event times. It does not replace \(t_i\).

---

## 3. Invariants

### I1. Engine immutability

Algo reads a `.fizz` proof and writes a play map beside it. Downbeats, raw stamps, residuals, and \(G\) stay as the engine emitted them.

### I2. One warp for the challenge

\(W\) is a function of media time alone. Vocal, bed, and edit ride the same map. A stream-specific warp would move one tape off the picture.

### I3. Downbeat pinning

Every downbeat admitted to a section lands on the play grid implied by \(\varphi^\*\). That grid is the standard metronome only when \(\varphi^\* = 1\). Picture and target use the same grid. Residual rush and drag stay in the audio only up to \(\varepsilon\).

### I4. Order

\(W\) is continuous and strictly increasing. Events do not cross or collapse. A requested alignment that violates anchor order or the slope interval is refused.

### I5. Shared source, per-arrangement correction

Every arrangement of a challenge cites the same `.fizz`, the same section partition, and the same attractor \(b^\*\). Each arrangement stores its own \(\varepsilon\), \(\varphi^\*\), and \(W\). Players of one arrangement share that warp. A harder arrangement may use a smaller \(\varphi^\*\) and a deeper ratio vocabulary. It may not invent a different attractor tempo or a stream-specific speed.

### I6. Honest refusal

A bar whose macro scale \(\alpha_m\) falls outside the declared interval cannot join the section. A transient whose anchor would force the full slope outside \([\gamma_{\min},\gamma_{\max}]\) remains unanchored. A section that cannot cover its bars at one \(b^\*\) is not given a fake tempo.

### I7. Reconstruction

From play time \(\tau\) and stored knots, the reader recovers the unique media instant \(W^{-1}(\tau)\). For every event, the validator must recover \(W^{-1}(c_i)=t_i\) within tolerance. Scores audit back to the hash-bound tape.

---

## 4. What this surface rules out

### Proposition 1. Macro standardization has one fraction-preserving solution.

**Claim.** Fix the observed downbeats and the standard downbeat times \(\tau_m\). There is exactly one map that is affine on each bar, pins \(d_m \mapsto \tau_m\), and preserves within-bar fraction.

**Proof.** On a single bar the two endpoint conditions pin a unique affine function. The fraction coordinate \(u\) is the barycentric coordinate of that affine function. A second affine function with the same endpoints agrees everywhere on the bar. Concatenating the bars gives uniqueness of \(W_0\).

**Consequence.** Once \(b^\*\) and the downbeat set are chosen, the macro warp is determined. Any additional transient alignment is a distinct micro-warp claim and must publish its own knots.

### Proposition 2. A caption change without a warp does not standardize the clip.

**Construction.** Suppose play targets advance by the constant \(\Delta^\*\) while the video keeps the observed durations \(\Delta_m\). After \(M\) bars the pictured downbeat and the chart downbeat differ by

\[
\sum_{j=0}^{M-1} (\Delta_j - \Delta^\*)
\]

**Consequence.** Relabeling BPM leaves the error in the player's window and in the picture. The macro warp is the object that sets this sum to zero, because \(W_0(d_m) - W_0(d_0) = m\Delta^\*\) by construction.

### Proposition 3. Tracking every bar is entrainment-free, and therefore unplayable.

**Construction.** The performed beat length inside bar \(m\) is \(\Delta_m / N\). If \(b_m\) changes from bar to bar by more than a tempo just-noticeable difference, that beat length is a new interval every bar. A player can learn an interval only if it repeats.

**Consequence.** Identity speed (\(\varphi = 0\)) is the original audio. It is legal ranked play when every bar already lies inside that arrangement's \(\varepsilon\). It is refused when the wander exceeds \(\varepsilon\). Easy, with a tight \(\varepsilon\), may have to correct. Hard, with a loose \(\varepsilon\), often does not. Local \(b_m\) is the thing being corrected toward \(b^\*\). It is not itself a play tempo.

The entrainment minimum is a product constant: a section needs a run of bars long enough to read. A shorter blip is absorbed into its neighbors, or cut out at an `edit_cut`, rather than published as its own tempo.

### Proposition 3b. The legal correction is the smallest one that meets \(\varepsilon\).

**Claim.** Among strengths \(\varphi \in [0,1]\) that leave every bar's remaining log-tempo error at most \(\varepsilon\), the accuracy objective selects the minimum.

**Proof.** Audio modification of bar \(m\) is \(\varphi \left|\log(b_m/b^\*)\right|\), which is strictly increasing in \(\varphi\) wherever the bar is not already at \(b^\*\). The constraint \((1-\varphi)\left|\log(b_m/b^\*)\right| \le \varepsilon\) rearranges to a lower bound on \(\varphi\). The maximum of those lower bounds, clipped to \([0,1]\), is \(\varphi^\*\). Any larger strength modifies the audio without buying accuracy the arrangement asked for.

**Consequence.** Full standardization is what you do when \(\varepsilon = 0\). It is not what you do by default. If \(\varphi = 1\) would push a bar outside the stretch interval, that bar cannot be made accurate enough for this arrangement. It splits or leaves the ranked clock. A micro-warp inside the bar is further audio modification, so it stays off unless the bar correction still leaves a voted event outside the arrangement's timing budget.

### Proposition 4. Macro warp preserves phase; micro warp preserves only declared anchors.

**Proof.** Inside a bar, \(W_0\) multiplies every media-time offset by the same \(\alpha_m\) and pins both endpoints. The phase of an event,

\[
\psi_i = \frac{t_i - d_m}{\Delta_m}
\]

is therefore unchanged when written as a fraction of the play bar. A locked vocal and a \(p\!:\!q\) vocal keep those relations under the macro warp.

A nonlinear \(h_m\) does not preserve every fractional relation. It preserves endpoints, order, coincidence, and the positions explicitly fixed by its anchors. If a 3:2 relation must remain exact, the relevant events from both tapes must enter the same feasible anchor set with 3:2 target positions.

A warp that pulled only the vocal would change the relation the engine proved while leaving the bed and picture elsewhere.

**Rule.** Macro-only mode preserves all phase relations. Micro mode preserves only the relations represented in its shared anchors. It is never per tape.

### Proposition 5. Independent target snapping is not a time warp.

Suppose two source events satisfy \(t_i<t_j\), but independent snapping requests \(g_i\ge g_j\). No strictly increasing function \(W\) can satisfy both \(W(t_i)=g_i\) and \(W(t_j)=g_j\). If \(g_i=g_j\), the map is not injective. If \(g_i>g_j\), it reverses time.

Even when the target order is valid, two adjacent anchor pairs may require

\[
\alpha_m
\frac{y_{j+1}-y_j}{x_{j+1}-x_j}
\notin [\gamma_{\min},\gamma_{\max}],
\]

which is mathematically invertible but outside the media-quality budget.

**Rule.** The algo selects an ordered feasible subset of candidate anchors. Rejected candidates remain events, not warp knots. A collection of snapped timestamps is not a play map.

### Proposition 6. A shared warp removes target/media quantization error.

For any engine event, the heard transient appears at \(W(t_i)\). The only judgement time consistent with that heard event is

\[
c_i=W(t_i).
\]

Therefore the mathematical target/media discrepancy is zero. For an anchor, \(c_i=g_i\); for a non-anchor, \(c_i\) may be off-grid.

The provisional Exact radius is still consumed by detector error, audio scheduling, display latency, input timestamping, calibration, and player error. Warp implementation error is an additional measured term. It is not licensed to consume the full 35 ms merely because the equation is exact.

**Rule.** The chart uses the warped event time or omits the event. It never snaps a target away from the heard transient after \(W\) has been frozen.

### Proposition 7. The standard tempo is a geometric median, then a name.

**Proof.** For a fixed section, \(\Psi(b) = \sum_m \mu_m |\log b_m - \log b|\) is minimized at the weighted geometric median of the \(\{b_m\}\). Any other candidate, including the arithmetic mean, pays more log-stretch.

The playable name is the element of the allowed set \(S\) nearest that median in \(\Psi\), subject to every included bar lying in \([\alpha_{\min}, \alpha_{\max}]\).

\(S\) is taken around the engine's already chosen tactus, not re-opened as an octave search. Half-time and double-time were aliases of one grid in the engine proof. The algo inherits the name the engine accepted and rounds that name onto \(S\).

Integer BPM wins a tie. A non-integer engine tempo is kept only when rounding pushes some bar through the stretch interval.

### Proposition 8. Sectioning and tempo selection are one model-selection problem.

If every bar may open a section, choosing \(b^\*=b_m\) gives zero macro deformation. That is the same overfit FizzEngine forbids when phase is reopened every bar: perfect reconstruction and no repeated pulse.

For an admissible section \([p,q)\), define

\[
J(p,q)
= \min_{b\in S}
  \left[
    \sum_{m=p}^{q-1}
    \mu_m\left|\log\frac{b_m}{b}\right|
    + \lambda_{\mathrm{round}}R(b)
  \right],
\]

subject to the bar-scale bounds. \(R(b)\) is zero for a preferred integer name and positive for a less readable name.

Choose a partition \(\mathcal{P}\) by

\[
\min_{\mathcal{P}}
\left[
  \sum_{(p,q)\in\mathcal{P}} J(p,q)
  + \lambda_{\mathrm{section}}|\mathcal{P}|
\right],
\]

with boundaries restricted to engine tempo boundaries, accepted edit cuts, or a separately justified emergency split.

This can be solved by dynamic programming over bars. The section toll makes “one tempo per bar” lose unless the deformation reduction is large enough to pay for a new period the player must learn.

**Rule.** The standard tempo cannot be selected independently and then rescued with arbitrary splits. The partition and its tempos are the winning model together.

---

## 5. Worked bars

Four observed 4/4 bars, durations in milliseconds:

| Bar | \(\Delta_m\) | \(b_m\) |
|---|---:|---:|
| 0 | 1960 | 122.45 |
| 1 | 2040 | 117.65 |
| 2 | 1880 | 127.66 |
| 3 | 2010 | 119.40 |

The geometric median of the tempos sits near 122. The integer candidate \(b^\* = 122\) has

\[
\Delta^\* = \frac{4 \cdot 60000}{122} = 1967.21\text{ ms}
\]

| Bar | \(\alpha_m\) | \(r_m\) | \(\psi_m\) |
|---|---:|---:|---:|
| 0 | 1.004 | 0.996 | 0.004 |
| 1 | 0.964 | 1.037 | 0.036 |
| 2 | 1.046 | 0.956 | 0.045 |
| 3 | 0.979 | 1.022 | 0.021 |

Every bar is within about 5% of unity. The section is playable at 122. Downbeat 0 stays put. Downbeat 4 arrives at \(4\Delta^\*\) on the play clock, not at \(1960+2040+1880+2010 = 7890\) ms. The 21 ms the raw bars drifted is absorbed as rate, not handed to the player.

Bar 2 at \(\alpha = 1.046\), if implemented by resampling, shifts pitch by

\[
1200 \log_2(1.046) \approx 78\text{ cents}
\]

most of a semitone. Pitch-preserving stretch is the default. Resampling is a declared effect, and the cents shift is stored. Rhythm charts name source pitch. The player hears whatever the warp did.

A bar of 1600 ms inside this section is 150 BPM and \(\alpha = 1.23\). It does not join 122. It becomes its own section only if it can entrain, or it stays off the ranked clock.

---

## 6. Canonicalization

Algo runs after the engine proof validates. A failed engine tape has nothing to standardize.

### Test A. Take observed downbeats

Use the meter owner's downbeats on the media clock. Ignore the ultra per-bar curve as a play tempo. Use it only as a diagnostic that these downbeats existed.

If the engine returned `no_grid`, algo returns no play map.

### Test B. Generate section candidates

Candidate boundaries come from admitted engine tempo changes and `edit_cut` events. Detector jitter inside one engine segment is not a boundary. An emergency split is a declared fallback when no candidate tempo satisfies the bar-scale bounds; it carries a penalty larger than a supported boundary.

Enforce a minimum entrainment length except at media start or end. A one-bar standard section is ordinarily a failed standardization, not a solution.

### Test C. Jointly select sections and \(b^\*\)

1. Compute \(b_m\) from observed bar durations.
2. For every admissible interval \([p,q)\), compute its weighted geometric median.
3. Project that median onto \(S\) near the engine tactus; the octave is already decided.
4. Discard candidates that violate any bar-scale bound.
5. Compute \(J(p,q)\).
6. Use dynamic programming to minimize total section cost plus section toll.
7. On an exact tie, prefer fewer sections, then integer tempos, then lexical serialization order.

### Test D. Build the macro warp \(W_0\)

Apply the unique bar-affine map. Check continuity at every downbeat, strict increase, and \(W_0(d_m)=\tau_m\).

### Test E. Generate candidate transient anchors

Only engine events with an accepted rational address may propose a grid anchor. Give each proposal a weight from salience, detector confidence, relation importance, and author lock.

For each bar:

1. add boundary anchors \((0,0)\) and \((1,1)\);
2. convert event/address pairs to \((x_j,y_j)\);
3. group genuine chords before testing injectivity;
4. reject candidates outside the allowed subdivision menu;
5. do not privilege a stream merely because it produced more events.

### Test F. Select a feasible anchor subset

Sort candidates by source phase. Select the highest-scoring subset whose target phases are strictly increasing and whose adjacent full slopes satisfy

\[
\gamma_{\min}
\le
\alpha_m
\frac{\Delta y}{\Delta x}
\le
\gamma_{\max}.
\]

Without the corner term this is a longest-path problem in a directed acyclic graph:

- each candidate anchor is a node;
- an edge \(i\to j\) exists only when \(x_i<x_j\), \(y_i<y_j\), and the slope bound passes;
- node reward and edge deformation costs come from \(A(K)\);
- the best positive-score path from \((0,0)\) to \((1,1)\) is the accepted knot sequence.

With the corner term, dynamic-programming state keeps the previous edge as well as the current node. The search is still finite and deterministic.

If no path beats zero, retain the boundary-only macro warp. This produces a proof of why each transient could or could not be aligned without making micro-warping mandatory.

### Test G. Build the full warp \(W\)

Interpolate linearly between accepted knots for the canonical mathematical map. Validate continuity, strict increase, slope bounds, and exact anchor equalities.

A renderer may use a smoother monotone curve only if it stays within a declared render tolerance of the canonical map, preserves the same knots, and passes the same slope bounds. The scorer and replay refer to the canonical map, not an undocumented DSP approximation.

### Test H. Publish the play contract

Store the engine hash, section partition, \(b^\*\), media and play downbeats, every accepted knot, rejected-anchor reason codes, slope policy, pitch policy, renderer version, and each \(c_i=W(t_i)\). Arrangements reference this object. They do not carry a private tempo or warp.

Determinism: same `.fizz`, same algo version, same bounds, same play map bytes.

---

## 7. The proof object

FizzRanked Algo writes a play map. It does not write over `.fizz`.

```yaml
play_map_version: "1.0.0"
play_map_id: uuid

engine:
  fizz_id: uuid
  fizz_self_hash: sha256
  media_content_hash: sha256

algo:
  name: fizzranked-algo
  version: semver
  profile_id: string
  section_toll: number
  macro_scale_bounds: [number, number]
  full_slope_bounds: [number, number]

sections:
  - media_start_ms: number
    media_end_ms: number
    play_start_ms: number
    bpm: number
    meter: { beats: int, beat_unit: int }
    boundary_reason: media_start | engine_tempo | edit_cut | emergency
    bars:
      - media_downbeat_ms: number
        next_media_downbeat_ms: number
        play_downbeat_ms: number
        next_play_downbeat_ms: number
        alpha: number
        knots:
          - x: number
            y: number
            event_id: string | null
            target_address: rational | null

events:
  - event_id: string
    media_time_ms: number
    play_time_ms: number
    anchor: boolean
    rejection_reason: null | order | slope | duplicate | no_address

render:
  canonical_interpolation: piecewise_linear
  audio_policy: pitch_preserving | resample
  render_tolerance_ms: number
  renderer_name: string
  renderer_version: string
  rendered_asset_hash: sha256 | null

self_hash: sha256
```

Normalized `x` and `y` are stored rather than inferred from floating BPM so the map survives future arithmetic changes. Downbeats are repeated as explicit endpoints so each bar validates independently.

For ranked playback, one of two things must be pinned:

1. a pre-rendered, hash-bound transformed asset; or
2. a renderer implementation and tolerance whose output timing has passed the same fixture suite.

A browser's unconstrained `playbackRate` is not itself a ranked contract. The play map is exact; the renderer must prove that the heard and pictured output follows it closely enough.

The validator recomputes:

- section and bar continuity;
- every \(\alpha_m\);
- every knot slope;
- strict anchor order;
- \(W(t_i)=c_i\);
- \(W^{-1}(c_i)=t_i\);
- the engine and media bindings;
- canonical serialization and `self_hash`.

Only after those checks may an arrangement cite the play map.

---

## 8. What is solved

1. **Where play begins.** After a valid engine proof, never inside the detector.
2. **What is standardized.** A jointly selected section partition and one tempo per section, named from the geometric median of observed bar tempos in the engine's tactus octave.
3. **How macro timing follows.** The unique bar-affine warp. Stretch and compression are \(\alpha_m\). Playback rate is \(1/\alpha_m\).
4. **How transients line up.** A maximum-value, order-preserving anchor path under full-slope bounds. Not independent snapping.
5. **Why perfect accuracy is unplayable.** Identity scale leaves a new beat length every bar. The player never gets a period.
6. **Why a BPM relabel is not enough.** Without \(W\), bar error accumulates against the picture.
7. **What happens to polyrhythm.** Macro warp preserves it. Micro warp preserves it only when both sides of the relation are encoded in one feasible shared anchor set.
8. **Where Exact went.** The mathematical target is always the warped heard event. Exact remains for detector, renderer, device, calibration, and player error.
9. **What arrangements share.** The engine tape, the section cuts, and the attractor tempo. Each arrangement has its own \(\varphi^\*\) and its own play map. Harder means a larger \(\varepsilon\) and less audio change.
10. **What still round-trips.** Every committed play time inverts through stored knots to media time and the hashed tape.
11. **What a valid failure is.** A rejected anchor, refused bar, or unranked section—not a destructive snap.

---

## 9. What remains unproved

- The stretch interval. A working hypothesis is \(\alpha \in [0.94, 1.06]\), about three semitone-percent either way, tight enough that a resampled bar stays under a semitone and a pitch-preserving bar stays intelligible. The gold ear decides.
- Whether the full slope interval \([\gamma_{\min},\gamma_{\max}]\) should equal the macro interval or be tighter for short anchor spans.
- The entrainment minimum, in bars, for meme clips that are only a few seconds long.
- Whether pitch-preserving stretch keeps plosives sharp enough that speech onsets survive.
- The anchor-value function: how salience, confidence, author locks, and preservation of a named polyrhythm trade off.
- Whether piecewise-linear canonical knots need a monotone cubic render curve to avoid audible rate corners.
- Whether real-time rate changes at knots click, and whether smoothing can preserve pinned times and the slope proof.
- The render tolerance required so heard transients and canonical committed times remain inside the scoring error budget.
- Legal status of a real-time warp versus a stored mezzanine. The math is the same. The asset record is not. Transform permission is required either way. This document does not grant it.

Construction of these claims, including the synthetic fixtures that do not wait on a separator, is [BUILD-ENGINE-ALGO.md](BUILD-ENGINE-ALGO.md).

---

## 10. Falsification

A section passes only when:

1. \(W(d_m) = \tau_m\) for every admitted downbeat, within numeric tolerance.
2. \(W\) inverts: \(W^{-1}(W(t)) = t\) on a dense sample of each bar.
3. Every macro scale \(\alpha_m\) and every full knot-to-knot slope lie in their declared intervals.
4. Every accepted anchor satisfies \(W(t_i)=g_i\); every committed event satisfies \(W^{-1}(c_i)=t_i\).
5. No event order changes and no two distinct source times collapse.
6. In macro-only mode, every normalized phase relation is unchanged.
7. In micro mode, every relation claimed as preserved has all required events represented by feasible shared anchors.
8. The selected anchor path maximizes \(A(K)\) among feasible paths, with deterministic tie-breaking; if no path beats zero, the boundary-only path wins.
9. Two algo runs on the same `.fizz` match bytes.
10. A chart built on \(\tau\) and a chart built by relabeling BPM without warping disagree by the accumulated sum in Proposition 2, and the play chart is the one whose pictured downbeats hit the grid.
11. Arrangements that cite the challenge share one partition and one \(b^\*\) per section. They share a warp only when they share \(\varepsilon\).

Adversarial cases:

- four bars within 5%, as in §5, must accept a single integer \(b^\*\);
- one 150 BPM bar inside a 122 section must refuse or split, not average into a third tempo;
- two source events requesting the same grid time must group as a chord or refuse one anchor;
- crossed source/target orders must refuse at least one anchor;
- an order-valid pair whose required local rate exceeds the slope budget must refuse at least one anchor;
- a 3:2 vocal must keep its ratio in macro-only mode;
- a micro warp claiming to preserve 3:2 must anchor the relation on the shared map;
- a per-stream align attempt must fail validation;
- identity warp on wildly uneven bars must be rejected for a tight \(\varepsilon\), and accepted when every bar already lies inside \(\varepsilon\);
- a harder arrangement of the same tape must not receive a larger \(\varphi^\*\) than an easier one;
- one section per bar must lose to the section toll unless a supported boundary pays for it;
- an engine `no_grid` must yield no play map.

---

## 11. Boundary

```text
canonical media
    → FizzEngine          proof on t        (.fizz, immutable)
    → attractor           b*, sections      (shared)
    → arrangement         ε, φ*, W          (less correction as difficulty rises)
    → player              input on that τ
    → audit               W^{-1} back to the hash
```

The engine is finished with a tape when the tape can justify, reconstruct, and refuse a grid. The algo is finished with an arrangement when the audio has been changed only enough for that arrangement's accuracy, the picture matches the targets, and every hit still inverts to the original stamp.
