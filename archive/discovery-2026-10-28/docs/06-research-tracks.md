# 06 — Research tracks

[← Hub](./README.md) · Hypotheses: [07](./07-decisions-risks-open-questions.md)

---

## Program goal

Discover **where the idea is strong** and **where the media model breaks** — including disconfirming evidence.

---

## Track A — Timing feasibility (P0)

**Build:** diagnostic page recording keyboard/MIDI timestamps, frame callbacks, audio/visual calibration, device route, local video vs TikTok embed observations.

**Matrix:** Chrome, Edge, Firefox, Safari · macOS/Windows · wired vs Bluetooth · 60/120/144 Hz · background tab/focus.

**Decision:** ranked config requires stable calibration and low residual variance so **ordering is not dominated by jitter**.

| Deliverable | Owner |
|-------------|-------|
| Timing lab URL or local page | Eng |
| Export format spec (`diagnostic-run.json`) | Eng |
| Track A report with pass/fail matrix | Eng + design |

---

## Track B — Core fun & legibility (P1)

**Content:** 8–12 hand-authored challenges, 10–30s, mix of speech-to-pitch, polyrhythm, voicing, meme literalism; all four difficulties; ≥2 creator voices.

**Participants (target n=40):**

| Cohort | n |
|--------|---:|
| Expert keyboardists | 10 |
| Theory-literate intermediate | 10 |
| Rhythm-game players | 10 |
| Curious casuals | 10 |

**Metrics:** time to first input/clear, retries/session, difficulty switches, early/late comprehension, fairness, improvement over 5 attempts, share desire, video help vs distraction.

| Deliverable | When |
|-------------|------|
| Challenge canon v1 (3–5 for P1 exit) | P1 |
| Full 8–12 set | Before research beta |
| Track B readout deck | After sessions |

---

## Track C — Creator workflow (Alpha)

Same three source types for 5 creators: MIDI performance, sung monophonic, speech/noise meme.

**Primary metric:** **time to approved playable chart** — not transcription accuracy alone.

| Deliverable |
|-------------|
| Operation timing log (align, hand assign, reduce, publish) |
| Creator NPS on draft usefulness vs repair burden |

---

## Track D — Platform spike (dated evidence log)

**TikTok:** sandbox app, Login Kit, video list, Embed Player jitter, deletion behavior, Content Posting draft test, guideline checklist.

**Instagram:** professional login, optional `media_url`, oEmbed restrictions, publish sandbox, document **no ranked sync surface**.

**Deliverable:** `research/platform-spike-YYYY-MM-DD.md` with screenshots and API responses (recheck before app review).

---

## Track E — Rights & policy (counsel)

Before public uploads or monetized transforms: upload licence, sync/derivative treatment, US DMCA / CA notice regimes, platform dev terms, minors, export branding, AI model licences.

**Deliverable:** counsel memo + product controls checklist (attestation, takedown, repeat infringer, hash block list).

---

## Track F — Rating validity (post-attempt volume)

Empirical chart difficulty, input mode fairness, performance measure reliability, ghost matchmaking simulation, Glicko-2 only for head-to-head outcomes.

---

## Research calendar (suggested)

```text
Week 1–2   Track A + game-core + timing lab
Week 3–6   Track B on P1 build; seed 3–5 challenges
Week 4–8   Track D spike in parallel (1 engineer-day/week)
Week 8+    Alpha Track C; Track E counsel kickoff
Ongoing    Track F after ≥500 ranked attempts/chart
```

---

## Instrumentation (product events)

Calibration complete · attempt start/finish · retry · difficulty switch · share click · challenge→play conversion · editor op durations (Alpha) — **not** raw creative uploads in analytics by default.
