# 07 — Decisions, risks & open questions

[← Hub](./README.md)

---

## Locked decisions (ship unless new evidence)

See [01 — Executive brief](./01-executive-brief.md) for the full list of ten.

---

## Hypotheses & pivot signals

| Hypothesis | Evidence for | Pivot if against |
|------------|--------------|------------------|
| Short video improves acquisition | More starts/shares vs playfield-only | Video only on share wrapper |
| Four arrangements funnel skill | Fail → down → up progression | Adaptive rec or fewer tiers |
| Two-hand polyrhythm = identity | Players ask for more hand independence | Narrow to expert tool |
| AI saves creator time | Median approve time drops | MIDI-first only; drop AI from MVP |
| TikTok embed = casual play | Acceptable phase error | Preview only; require upload |
| Competitive rating = retention | Ghost/rematch return | Invest in authored progression |

---

## Risk register (top items)

| Risk | Severity | Early signal | Mitigation |
|------|:--------:|--------------|------------|
| Social API changes | High | Review rejection, missing fields | Owned upload core; adapter isolation |
| Copyright | Critical | Takedowns, weak warrants | Curated corpus, narrow grants, counsel |
| Browser latency unfair | Critical | Bluetooth complaints, wide variance | Calibration, segmented ranked matrix |
| Web MIDI excludes Apple mobile | High | iPhone traffic | Keycaps/touch; desktop handoff |
| Editor too complex | High | &gt;20–30 min for short clip | MIDI import, phrase tools, internal chart service |
| AI charts uncanny | Medium | High repair, low Fizz-ness | Named ops, human publish gate |
| Content cold start | High | Few levels | Small excellent canon |
| Live random battle safety | High | Chat/camera requests | Ghost/score-only first |

Full table: spec §19.

---

## Open questions (prioritized for research)

### Product (resolve in Track B)

1. Primary onboarding fantasy — meme / skill / publish?  
2. Pitch accuracy on Easy/Medium or rhythm-only?  
3. Source audio: full mix, ducked, stem, or player synth?  
4. Fail state vs always-finish with diagnostics?  
5. Owned visual metaphor vs falling-note trope?

### Technical (resolve in Track A / D)

1. TikTok `onCurrentTime` cadence and jitter by browser?  
2. Firefox Web MIDI for ranked?  
3. Keyboard ghosting on dense two-hand charts?  
4. Web Audio buffers vs HTML video as master for ranked short clips?  
5. Client vs server share render?

### Business

1. Creator Pro vs player cosmetics first?  
2. First market: musicians, students, rhythm gamers, or creator fanbases?  
3. Primary value on-site vs exported short video?

---

## Counsel & compliance checklist (before open UGC)

- [ ] Versioned rights attestation copy  
- [ ] DMCA agent + notice/counter-notice (US exposure)  
- [ ] Canadian notice-and-notice handling  
- [ ] Repeat infringer policy  
- [ ] Export watermark rules per platform  
- [ ] Age policy + moderation  

---

## Next actions (this week)

| # | Action | Track |
|---|--------|-------|
| 1 | Scaffold `@fizz/game-core` + golden test vector | A |
| 2 | Timing lab page with export | A |
| 3 | Pick 1 reference challenge (18s polyrhythm class) for chart authoring | B |
| 4 | Draft rights attestation v0 (non-legal, for counsel) | E |
| 5 | File TikTok sandbox app (if credentials available) | D |
