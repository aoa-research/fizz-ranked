# 03 — MVP matrix & delivery roadmap

[← Hub](./README.md)

---

## Candidate MVPs (experiments, not one mega-release)

### MVP A — Challenge Page (recommended first)

| Dimension | Detail |
|-----------|--------|
| **Promise** | Play a 20s impossible-looking Fizz challenge |
| **Tests** | Watch→play, two-hand legibility, 4-tier funnel, retry/share |
| **Build** | MP4, chart, keycaps+MIDI, calibration, URL, leaderboard |

### MVP B — Creator Studio

| Dimension | Detail |
|-----------|--------|
| **Promise** | Turn your clip or MIDI into a playable challenge |
| **Tests** | Authoring &lt;20 min for 20s clip, supply growth without internal team |
| **Adds** | Upload/transcode, timeline, MIDI import, reductions, publish states, rights |

### MVP C — TikTok-linked wrapper (spike only)

| Dimension | Detail |
|-----------|--------|
| **Promise** | Connect TikTok, pick public video, attach unranked level |
| **Tests** | Embed timing jitter, conversion vs app-review cost |
| **Note** | Embed for casual; **upload original** for ranked |

### MVP D — AI overdub lab

| Dimension | Detail |
|-----------|--------|
| **Promise** | Absurd but playable harmonizations from owned short media |
| **Tests** | Time saved vs repair burden; "Fizz-ness" vs generic AI |

### MVP E — Ghost battle

| Dimension | Detail |
|-----------|--------|
| **Promise** | Race another player's recorded run |
| **Tests** | Competitive retention without live sync / moderation surface |

---

## Explicitly not in first MVP

Open uploads · social scraping · paste-any-link · camera/voice chat · Omegle pairing · battle pass · paid cosmetics · auto public AI charts · one global Elo mixing input modes and difficulties.

---

## Difficulty model (summary)

Four **arrangements** of one musical idea — not four score thresholds.

| Tier | Intent |
|------|--------|
| Easy | Recognize the gesture — one hand or mirror, salient onsets |
| Medium | Perform the groove — simple polyrhythm, reduced voicings |
| Hard | Full authored idea — two-hand independence |
| Legend | Perform the joke literally — nested tuplets, max voicing |

Internal record = **difficulty vector** (density, simultaneity, hand independence, syncopation, reading horizon, etc.). Labels are buckets; **empirical difficulty** versions separately after attempts (IRT-style thinking).

---

## Delivery plan (engineering)

| Stage | Duration (guide) | Exit criteria |
|-------|------------------|---------------|
| **P0 Timing lab** | 1–2 engineer-weeks | Explain timing error on supported setups; reproduce run from event log |
| **P1 Curated challenge** | +2–4 weeks | External retry; users explain misses; 3–5 founder/partner levels |
| **Alpha Creator Studio** | +4–8 team-weeks | Partners publish without code changes; 8–12 quality challenges |
| **Research beta** | parallel tracks | One of AI / social / competition shows measurable retention or supply lift |

---

## MVP A — software slice (what "done" means)

```text
┌─────────────────────────────────────────────────────────────┐
│  Challenge page (fizzmemes.com/c/:slug)                     │
├─────────────────────────────────────────────────────────────┤
│  Client: game-core + playfield + local/WebAudio video       │
│  Server: attempt nonce, event ingest, shared scorer verify  │
│  Data: chart vN, arrangement vN, replay blob, leaderboard │
└─────────────────────────────────────────────────────────────┘
```

**Package boundaries for P0→P1:**

1. `game-core` — chart, judge, score (Node + browser, golden vectors)  
2. `play-client` — input adapters, calibration, renderer  
3. `api` — challenges, attempts, leaderboard (modular monolith)  
4. `assets` — CDN MP4 + immutable chart JSON  

Full API/module detail: [05 — Software MVP plan](./05-software-mvp-plan.md).
