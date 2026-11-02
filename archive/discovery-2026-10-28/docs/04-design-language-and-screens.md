# 04 — Design language & screens

[← Hub](./README.md) · Site IA: [08 — fizzmemes.com](./08-brand-and-site-fizzmemes.md)

---

## Design north star

**The video is the world. The chart is Geometry Dash. The reading is Glisso.**

The creator clip plays **full-bleed behind** the playfield — like a GD background, not a picture-in-picture. Over it sits an **opaque, overly dense treble + bass staff overlay**: nested tuplets, polyrhythm ratios, judgement line, HUD. It should look like an impossible etude you can *play*, not a piano-teaching app.

**Never show a piano keyboard as the playfield.** Keycaps exist only as a tiny input-mode badge in the chrome. MIDI is an input adapter, not the visual grammar.

---

## Visual thesis (v1)

| Layer | Job |
|-------|-----|
| **Background** | Creator video, slightly dimmed, always moving. Personality and joke stay in the world. |
| **Staff overlay** | Two opaque staves (treble / bass ≈ right / left or melody / foundation). Scrolling chart like GD obstacles. |
| **Judgement** | Vertical or horizontal strike line cutting **both** staves. Early/late lives on the line. |
| **HUD (top)** | BPM, accuracy, combo, difficulty, calibration confidence — Glisso-grade telemetry, GD-grade chrome. |
| **Complexity** | Nested tuplets, 5:4 labels, coincidence ticks, density meter. *Overtly complicated is the brand.* |

Left/right (or treble/bass) encoded with **cyan vs magenta noteheads + stem direction**, plus labels — never color alone.

---

## What this is not

| Avoid | Why |
|-------|-----|
| Piano-key falling notes / Synthesia | Reads as a toy, not Fizz |
| Worksheet-green correct/wrong only | Not a game |
| Tiny PiP video in a corner | Video is the world, not a thumbnail |
| Neon Guitar Hero lanes | Wrong genre memory |
| Clean “minimal” empty staves | Complexity *is* the meme |

---

## Visual system (tokens)

| Token | Role |
|-------|------|
| Treble / RH | Magenta noteheads, upper staff |
| Bass / LH | Cyan noteheads, lower staff |
| Coincidence | Both staves fuse (shared stem / bracket) |
| Overlay panel | Charcoal ~85% opaque over video |
| HUD | Tabular nums: BPM, ACC%, combo, ±ms |
| Surface | Near-black chrome; flat; no decorative gradients |

---

## Screen map (MVP A)

Landing (curated GD-style cards) → Challenge detail → Calibration (Glisso-like offset) → **Play (video world + staff overlay)** → Results (miss ticks on miniature staves).

---

## Play layout (desktop)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  FIZZMEMES   @creator · slug     LEGEND    BPM 80    ACC 97.4    ×41    │
│                               CAL ✓   +12ms late   MIDI · KEYCAPS       │
├──────────────────────────────────────────────────────────────────────────┤
│  ░░░░░░░░░░░░░  FULL-BLEED VIDEO (dimmed)  ░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  OPAQUE TREBLE STAFF  𝄞  5:4  3:2  nested tuplets  →  | judgement │ │
│  │  OPAQUE BASS STAFF    𝄢  polyrhythm  density ramp     |    line   │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                              (video continues around overlay)            │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Results (diagnostics-first)

Frozen video still. Overlay: composite ACC, Fizz/Clean/Rough/Miss counts, early/late histogram, **miss ticks drawn on mini treble/bass**, LH vs RH staff accuracy — still no keyboard.

---

## Mockups (v1 — video world + staff overlay)

### Homepage

Catalog cards named like the clips: BOMBOCLAT WALLAHI, BIG N CHUNKY × SPIN ME ROUND, TWO FISHES, DAD PRANK.

![Homepage](../assets/mockups/fizzmemes-home-gd.jpg)

### Play

BOMBOCLAT WALLAHI — video world, 5:4 / 7:5 on the staves.

![Play overlay](../assets/mockups/fizzmemes-play-overlay.jpg)

### Results

TWO FISHES — talking-head freeze, miss ticks on mini staves.

![Results](../assets/mockups/fizzmemes-results-overlay.jpg)

### Creator Studio

BIG N CHUNKY × SPIN ME ROUND — staff timeline, BPM 180.

![Studio](../assets/mockups/fizzmemes-studio-staves.jpg)

Studio timeline is **staff layers**, not a piano roll. Difficulty tabs reduce density on the same two staves.

---

## Share artifact (9:16)

Video stays full-bleed. Staff overlay + HUD burn in. End card: `fizzmemes.com/c/{slug}` — TikTok API export may strip Fizz chrome per platform rules.

---

## Accessibility (P1)

Reduced motion (staff still readable without scroll parallax) · high-contrast judgement · shape + label for hands · keyboard nav on results · stale-calibration warning (Bluetooth).
