# 02 — Product loop & design wedge

[← Hub](./README.md)

---

## Experience grammar (four familiar modes)

| Grammar | What players already know |
|---------|---------------------------|
| Short-form video | Personality, punchline, replayable clip |
| Music practice | Notation, transposition, polyrhythm, hand independence |
| Authored rhythm level | Telegraphing, retries, difficulty tiers, creator prestige |
| Competitive rating | Skill uncertainty, fair pools, seasonal ladders |

**Novelty:** the loop ties them together — clip → chart → challenge → diagnostic score → share/rebattle → new players.

```mermaid
flowchart LR
    A[Creator clip] --> B[Time-aligned chart]
    B --> C[Fizz Challenge]
    C --> D[Attempt + diagnostics]
    D --> E[Replay / share / ghost]
    E --> F[Remix & discovery]
    F --> C
```

---

## Reference wedge: Israel Strom / Fizz creator content

Collected context (see [`research/COLLECTED_INTEL.md`](../research/COLLECTED_INTEL.md)):

| Signal | Implication for product |
|--------|-------------------------|
| **Polytonal Polyrhythm Warmup** reel (~18s) went viral; transcriptions on MuseScore | Audience already treats the clip as a **level** to beat |
| Comments ask *"what game/site is this?"* | MVP job is **click and play**, not education about the category |
| Face-cam + dense chart + joke framing ("stop sending me this game") | **Personality survives** the game layer — don't strip humor for "clean" UI |
| Public difficulty claims (e.g. level 8, 80 BPM) | **Creator-declared difficulty** is marketing; **empirical difficulty** is a separate versioned metric |
| Fizz movement / FizzWiki / Vol. 1 (2025) | Launch corpus can partner with **rights-clear creator canon** |

**Design reference reel (external):** [Instagram — Polytonal Polyrhythm Warmup](https://www.instagram.com/israelstrommusic/reel/CoDEB66p2nl/)

---

## Playfield (locked visual)

**Video is the Geometry Dash world.** Treble + bass staves are an **opaque overlay** — nested tuplets, polyrhythm labels, HUD (BPM, ACC, combo). Input is keycaps/MIDI; **the UI is not a piano.** See [04 — Design](./04-design-language-and-screens.md).

---

## Non-negotiable feel

It must read as **game made from music theory**, not a worksheet with particles.

| Must | Must not |
|------|----------|
| Fast retry | Long failure animations |
| Short shareable runs | 3-minute grading sessions |
| Musically satisfying errors | Pure `%` without story |
| Authored "moments" | Beat-detector-only charts |
| Diagnostics (early/late, hands) | Opaque single number |
| Jokes and cadence bait preserved | Generic falling-note clone |

---

## Glisso as calibration precedent (not visual clone)

[Glisso](https://glisso.net/) validates browser-side music practice with:

- **Audio offset** (ms) — "raise if notes read late; Bluetooth often 100–300 ms behind"  
- **Show early and late** under the staff  
- **Calibrate** flow for output device delay  
- MusicXML/MIDI upload for custom material  

Fizz should **borrow calibration UX patterns**, not band-orchestra sight-reading UI. See [04 — Design](./04-design-language-and-screens.md).

---

## Primary fantasy (pick one for onboarding)

The spec lists three eventual audiences — onboarding should commit to one first:

| Fantasy | Onboarding emphasis |
|---------|---------------------|
| **"I can play the impossible meme"** | Challenge page, Legend badge, share card |
| **"I can get technically better"** | Diagnostics, difficulty funnel, hand independence |
| **"I can publish transformations"** | Creator Studio, rights attestation, export |

**Research recommendation:** lead with **impossible meme → retry → share** (MVP A), because the wedge reel already trained that expectation.
