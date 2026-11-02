# 08 — Brand & site: fizzmemes.com / fizzmemes.io

[← Hub](./README.md)

---

## Naming stack

| Layer | Name | Where it shows up |
|-------|------|-------------------|
| **Public brand & domain** | **Fizzmemes** | URL bar, share cards, social bio, app title |
| **Product line** | Fizz Challenges | "Play this challenge", leaderboard copy |
| **Engine / repo (internal)** | Fizz Theory Engine | Code packages (`@fizz/game-core`), research spec, engineering docs |
| **Content genre** | Fizz | Creator community, FizzWiki, musical identity |

**Rule:** Users never need to hear "Theory Engine." They land on **fizzmemes.com**, tap a meme-level challenge, and share a link that stays on-brand.

---

## Domain strategy

| Domain | Role | Recommendation |
|--------|------|----------------|
| **fizzmemes.com** | Canonical marketing + product | **Primary** — short, memorable, matches existing `fizzmemes` community |
| **fizzmemes.io** | Product/dev alias | **Redirect → .com** (or staging: `staging.fizzmemes.io`) |

Also register/ hold:

- `www` → apex redirect  
- `api.fizzmemes.com` — REST + WebSocket (or path `/api/v1` on same origin for MVP simplicity)  
- `cdn.fizzmemes.com` — video + chart bundles (signed URLs)

**MVP simplification:** single origin `fizzmemes.com` with `/api/*` behind the same app until traffic warrants split.

---

## Information architecture

```text
fizzmemes.com/
├── /                          Featured challenges, "play the meme"
├── /c/{slug}                  Challenge detail → Play
├── /c/{slug}/play             Fullscreen play (optional clean URL)
├── /c/{slug}/board            Leaderboard (keyboard | MIDI tabs)
├── /r/{attemptId}             Shareable result + replay
├── /creators                  Curated creator directory (P1)
├── /@{handle}                 Creator profile + their challenges
├── /studio                    Creator Studio (Alpha, auth-gated)
├── /lab/timing                Timing diagnostic (internal / flag)
├── /legal/terms · /privacy
└── /connect/tiktok            OAuth callbacks (Phase 4+)
```

**Share URL (growth default):** `https://fizzmemes.com/c/polytonal-warmup?d=legend`  
**Result share:** `https://fizzmemes.com/r/a_8xk2…` (Open Graph → score card preview)

---

## Site personality (fizzmemes.io/com)

| Pillar | Expression on site |
|--------|---------------------|
| Meme-native | Challenge titles and thumbnails feel like feeds, not LMS courses |
| Theory-as-game | Diagnostics use musician language (early/late, LH/RH), not arcade alone |
| Creator-first | `@handle` attribution on every play surface and export end card |
| Anti-slop | Dark, flat UI; no stock "gaming" gradients; cyan/magenta hand lanes |

**Homepage hero (copy direction):**

> **Play the meme.**  
> Short creator clips turned into ranked music-theory challenges — then share your run.

Primary CTA: **Play featured challenge** → `/c/…`  
Secondary: **For creators** → `/studio` (waitlist until Alpha)

---

## Browser chrome & meta (every public page)

```html
<title>{Challenge title} · Legend · Fizzmemes</title>
<meta property="og:site_name" content="Fizzmemes" />
<meta property="og:url" content="https://fizzmemes.com/c/{slug}" />
<link rel="canonical" href="https://fizzmemes.com/c/{slug}" />
```

Favicon: stylized **F** or fizz bubble — avoid generic controller icon.

---

## Email & accounts

| Use | Address |
|-----|---------|
| Support | support@fizzmemes.com |
| Legal / DMCA | legal@fizzmemes.com |
| No-reply | noreply@fizzmemes.com |

Auth: email/passkey/Google first; `@handle` is display, not login. TikTok/Instagram link for attribution only (spec §6.4).

---

## Share artifact branding

| Destination | Branding |
|-------------|----------|
| **On-site replay / result** | Full Fizzmemes UI + `fizzmemes.com/r/…` |
| **9:16 export for generic social** | End card: challenge name + **fizzmemes.com** QR (no huge watermark on video subject) |
| **TikTok API export** | Platform-clean per TikTok guidelines; link in caption to fizzmemes.com |

---

## Environment map

| Environment | URL |
|-------------|-----|
| Production | https://fizzmemes.com |
| Staging | https://staging.fizzmemes.io (or `dev.fizzmemes.com`) |
| Local | http://localhost:5173 (Vite) with `/c/demo` seed |

---

## Mockups & docs

Landing and play concepts should show **`fizzmemes.com`** in the address bar. See [04 — Design language](./04-design-language-and-screens.md) and `assets/mockups/fizzmemes-home-gd.jpg`.
