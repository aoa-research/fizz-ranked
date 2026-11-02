# Collected intel — Fizz Theory Engine research

**Gathered:** October 28, 2026  
**Purpose:** External context for wedge, competitors, and platform facts. Recheck platform docs before implementation.

---

## Creator wedge — Israel Strom / Fizz

| Item | Detail | Source |
|------|--------|--------|
| Viral warmup reel | "Polytonal Polyrhythm Warmup" — ~18s, C major / A minor | [SheetMusicGo listing](https://www.sheetmusicgo.com/en/sheetmusics/114077576507081) |
| Original reel | Instagram `@israelstrommusic` | [Reel CoDEB66p2nl](https://www.instagram.com/israelstrommusic/reel/CoDEB66p2nl/) |
| Community transcription | patrick__dav MuseScore transcription drove secondary virality | Reel caption / TikTok discover |
| Fizz canon | Fizz Vol. 1 (2025) with phonon; Strom as theorist/educator | [FizzWiki — Israel Strom](https://fizzwiki.com/Israel_Strom) |
| Content pattern | Nested tuplets, polyrhythm challenges, "what game is this" comments | TikTok discover / community stitches |

**Product read:** Audience already performs the **social contract of a level** — the MVP supplies the missing **URL and scorer**.

---

## Catalog names (sampled Oct 28, 2026)

Challenge titles should sound like the clip, not like etudes.

| Title on Fizzmemes | Kind | Notes |
|--------------------|------|--------|
| BOMBOCLAT WALLAHI | Talking / skit | Jacob Berger food-cart sketch; spring 2026 brainrot edits ([KYM](https://knowyourmeme.com/memes/bomboclat-wallahi)) |
| BIG N CHUNKY × SPIN ME ROUND | Mashup | Chipmunk-speed Dead or Alive over “Big and Chunky” |
| TWO FISHES | Talking / argument | Love Island–style sound; straight-faced opinions |
| DAD PRANK | Prank | Fake-boyfriend text / parent reaction |
| SHAVING CREAM | Prank | Reveal + reaction |
| READ FASTER BESTIE | Talking / lip-sync | POV caption + scream reaction |

Plus: political podium clips, ramalama costume walks, pet-does-human-things. Chart is the Fizz part — nested tuplets over the original audio, not a cover of the meme’s “meaning.”

---

## Practice-tool precedent — Glisso

| Feature | Relevance to Fizz |
|---------|-------------------|
| Browser music practice | Validates web as primary surface |
| Audio offset (ms) | Required for ranked fairness |
| Bluetooth latency warning | UX copy + recalibrate prompts |
| Show early/late | Diagnostics grammar |
| MusicXML/MIDI upload | Creator Studio import path |
| Focus mode / results coloring | Optional assist modes for Easy |

Site: [glisso.net](https://glisso.net/) — fetched October 28, 2026.

---

## Platform facts (summary — see spec §6 for citations)

### TikTok

- Login Kit (OAuth), Display API (`video.list`), Embed Player with play/pause/seek/`onCurrentTime`
- No general raw download entitlement from video list
- Content Posting API for creator-approved export; app review required for public posting at scale

### Instagram

- Professional (Business/Creator) accounts for media API; Basic Display retired for consumers (Dec 2024)
- `media_url` may be absent on protected content
- oEmbed: display only — no extraction/transform/persistence

---

## Rhythm / theory game references (design comps, not clones)

| Reference | Borrow | Avoid copying |
|-----------|--------|----------------|
| Geometry Dash | Authored moments, difficulty prestige, retry loop | Single-lane jump metaphor only |
| osu! / StepMania | Timing windows, replay precision | Anime UI skin |
| Synthesia / Piano Tiles | Two-hand pitch lanes | Passive listening feel |
| Chess.com ratings | Glicko-family uncertainty for battles | Single global number across modes |

---

## AI / chart pipeline research pointers

| Tool | Use |
|------|-----|
| FFmpeg | Mezzanine + audio extract |
| librosa | Onset/tempo baselines |
| Spotify Basic Pitch | Polyphonic MIDI candidates (one instrument best) |
| Demucs (archived) | Optional separation — expensive |
| AIIDE chart partitioning paper | Human-editable pipeline vs opaque generation |

Links in spec §12.2 and §23.

---

## Screenshot / asset index

| Asset | Location |
|-------|----------|
| Homepage | `assets/mockups/fizzmemes-home-gd.jpg` |
| Play (video + staff overlay) | `assets/mockups/fizzmemes-play-overlay.jpg` |
| Results | `assets/mockups/fizzmemes-results-overlay.jpg` |
| Creator Studio | `assets/mockups/fizzmemes-studio-staves.jpg` |

---

## Evidence log template (Track D)

When running platform spikes, append entries:

```markdown
### YYYY-MM-DD — TikTok Embed Player jitter (Chrome/macOS)
- App ID / sandbox:
- Browser:
- Observation:
- Screenshot:
- Conclusion:
```

Save as `research/platform-spike-YYYY-MM-DD.md`.
