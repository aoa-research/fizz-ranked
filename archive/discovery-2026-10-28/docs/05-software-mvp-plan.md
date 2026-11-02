# 05 — Software MVP plan

[← Hub](./README.md) · Full detail: spec §8–13

---

## Architecture stance

**Modular monolith + workers** — not microservices on day one.

```mermaid
flowchart TB
    subgraph Browser
      UI[App UI]
      GE[game-core in client]
      IA[Input adapters]
      RP[Replay recorder]
    end
    subgraph Core
      API[HTTP API]
      DB[(PostgreSQL)]
      Q[Job queue]
      OBJ[Object storage + CDN]
      SCORE[Authoritative scorer]
    end
    subgraph Workers
      MEDIA[FFmpeg]
      ML[Transcription - later]
    end
    UI --> API
    GE --> SCORE
    RP --> API
    API --> DB
    API --> OBJ
    API --> Q
    Q --> MEDIA
```

---

## Stack candidate (TypeScript-first)

| Layer | Choice |
|-------|--------|
| Monorepo | TypeScript |
| UI | React (Next.js or Vite) |
| Game logic | `@fizz/game-core` — **no DOM dependency** |
| Playfield | Video world + Canvas/WebGL **staff overlay** (not piano keys) |
| Audio/input | Web Audio, Web MIDI adapters |
| API | Node + PostgreSQL |
| Queue/cache | Redis-compatible queue; Redis = disposable cache only |
| Media | S3/R2 + CDN; Python worker for FFmpeg/ML later |
| Observability | OpenTelemetry + product events |

**Golden rule:** one scoring package in **browser and server** with shared test vectors.

---

## Core entities (media model)

Three records must never collapse:

### SourceMedia

What the creator points at — upload, embed reference, licensed library, etc.

### PlayableAsset

File the service may transcode, analyze, serve (mezzanine, web video, stems, share render).

### RightsGrant

Explicit `allowed_operations`: `display | transcode | analyze | transform | publish | export`  
**Do not infer `transform` from `platform_embed_only`.**

Also: `Chart`, `Arrangement`, `Attempt`, `Replay` — see spec §5.1.

---

## Clock hierarchy (ranked uploads)

1. Monotonic engine clock  
2. Affine map engine time → chart time  
3. `requestVideoFrameCallback` for drift observation  
4. Web Audio schedule when locally controlled  
5. Judge **raw input timestamps** after calibration offsets  

**Never score from CSS animation position.**

TikTok embed: treat `onCurrentTime` as observed external clock; **unranked** until jitter study passes.

---

## Input event (unified)

```ts
type InputEvent = {
  eventId: string;
  source: "keyboard" | "midi" | "touch";
  deviceClass: string;
  lane: number;
  pitch?: number;
  velocity?: number;
  action: "down" | "up";
  rawTimestampMs: number;
  calibratedChartTimeMs: number;
};
```

Ranked matrix (initial):

| Environment | Keycaps | MIDI | Ranked |
|-------------|:-------:|:----:|:------:|
| Chrome/Edge desktop | Yes | Yes | After calibration |
| Firefox desktop | Yes | Test | Beta |
| Safari desktop | Yes | No | Keycaps only |
| iOS browser | Touch | No | Casual |
| Android Chrome | Touch | Varies | Casual/beta |

---

## MVP A API sketch

```text
GET    /c/:slug                          → public challenge (canonical URL)
GET    /api/v1/challenges/:slug          → JSON bundle
POST   /api/v1/challenges/:id/attempts   → nonce, chart/ruleset refs, server time
POST   /api/v1/attempts/:id/events
POST   /api/v1/attempts/:id/finish
GET    /api/v1/attempts/:id/result
GET    /r/:attemptId                     → shareable result page
GET    /api/v1/challenges/:id/leaderboard?mode=keyboard|midi
```

Public routes live on **fizzmemes.com**; see [08 — Brand & site](./08-brand-and-site-fizzmemes.md).

Later (Alpha): uploads, projects, charts publish, OAuth — full list in spec §13.4.

---

## Scoring & ranked validity

**Judgement bands (provisional — calibrate with humans):**

| Label | |Δt| |
|-------|-----:|
| Fizz | ≤ 35 ms |
| Clean | ≤ 70 ms |
| Rough | ≤ 120 ms |
| Catch | ≤ 180 ms |
| Miss | > 180 ms or wrong lane/pitch |

Ranked attempt requires: ranked-eligible media/chart, supported client, calibration confidence, no buffer/seek/focus violations, **server reproduces client score**.

Anti-cheat MVP: attempt nonce, signed chart version, plausibility checks, delayed publication for extreme records — not perfect prevention.

---

## P0 → P1 implementation order

| Step | Output |
|------|--------|
| 1 | `game-core`: load chart JSON, judge events, emit replay + score vector |
| 2 | Browser harness: local MP4 + keyboard; export diagnostic JSON |
| 3 | Calibration UI + persisted profile per device |
| 4 | Web MIDI adapter behind feature flag |
| 5 | API: challenge static JSON + attempt verification |
| 6 | Staff overlay + HUD + results + public slug |
| 7 | Leaderboard + 3–5 seeded challenges |

---

## Test harness (game-core without browser)

```text
Input:  chart.json + calibration.json + events.jsonl
Output: judgements.json + scoreVector.json + checksum
```

Use as CI golden tests before any UI iteration.
