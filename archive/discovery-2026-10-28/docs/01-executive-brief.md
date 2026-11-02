# 01 — Executive brief

[← Hub](./README.md) · Full spec: [`THEORY_MVP_RESEARCH_SPEC.md`](../THEORY_MVP_RESEARCH_SPEC.md) · Site: [08 — fizzmemes.com](./08-brand-and-site-fizzmemes.md)

---

## Public face

**Fizzmemes** at **fizzmemes.com** (fizzmemes.io redirects). The first shipped experience is a shareable challenge URL: `fizzmemes.com/c/{slug}` — not a login wall or platform OAuth flow.

---

## Sharpest version of the product

> **Turn a short creator-owned video into a playable music-theory challenge, then turn the player's performance back into a shareable short-form artifact.**

The core object is not a repost, an imported Reel, or an AI song. It is a **Fizz Challenge**:

| Piece | Meaning |
|-------|---------|
| Source media | What the creator points at or uploads |
| Chart | Time-aligned musical targets (independent of video render) |
| Ruleset | Judgement windows, input mode, ranked eligibility |
| Arrangements | Easy / Medium / Hard / Legend views of the same musical idea |

---

## Recommended first MVP: **MVP A — Challenge Page**

**Promise:** *"Play this impossible-looking 20-second Fizz challenge."*

| In scope | Out of scope (for now) |
|----------|-------------------------|
| Creator-owned MP4 | Paste-any-link conversion |
| Authored chart + 4 difficulties | Public editor |
| Keycaps + desktop Web MIDI | TikTok/Instagram OAuth |
| Calibration + diagnostics | AI chart publishing |
| Score, replay log, public URL | Live battles, battle pass |
| Leaderboard by input mode | Open arbitrary uploads |

**What it tests:** watch → play conversion, two-hand legibility, difficulty funnel, retry + share behavior.

---

## Three things that are not the same thing

```text
OAuth account connection  →  identity, attribution, picker, export
Playable media asset      →  file the service may process and serve
Rights grant              →  creator attestation + allowed operations
```

Ranked play should assume **uploaded or licensed** assets, not social embeds.

---

## Product sequence (phases 0–6)

| Phase | Name | Purpose |
|------:|------|---------|
| 0 | Timing laboratory | Prove input, calibration, deterministic scoring, replay |
| 1 | Curated Fizz Challenges | Prove video + hard chart is fun and shareable |
| 2 | Creator Studio | Prove experts can author without engineering |
| 3 | AI-assisted chart draft | Speed authoring; human approval stays mandatory |
| 4 | TikTok link integration | Attribution + embed after core game works |
| 5 | Ghost races / ranked duels | Retention after scoring is trusted |
| 6 | Economy / cosmetics | Monetize demonstrated retention |

---

## Platform takeaway (one paragraph)

**TikTok** Login Kit + Display API + **Embed Player** (`onCurrentTime`, seek) is the strongest sync surface for an *experimental* wrapper — still **no reusable source file** for transform/ranked play.

**Instagram** APIs target **Professional** (Business/Creator) accounts; consumer personal Reel libraries are not the onboarding path. oEmbed is **display-only** (no extraction/transform).

---

## Immediate decisions (from spec §21)

1. Ranked play = uploaded/licensed asset.  
2. TikTok first for social spike; Instagram secondary.  
3. Keycaps first-class; MIDI enhances but cannot be required on Safari/iOS.  
4. Curated, rights-clean launch corpus.  
5. Editor MIDI-first; AI drafts later.  
6. Ghost before live random battle.  
7. Per-chart leaderboards before universal Elo.  
8. Versioned, segmented rating pools.  
9. Separate `SourceMedia` / `PlayableAsset` / `RightsGrant`.  
10. Personality and shareability are **core mechanics**, not marketing bolt-ons.

---

## Success signals for Prototype 1 exit

- External testers **retry voluntarily** without prompting.  
- They can **explain why they missed** using early/late + hand diagnostics.  
- At least one challenge shows **difficulty switching** (fail Legend → clear Medium → retry Hard).
