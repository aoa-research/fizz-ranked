# FizzRanked UI redesign primitives

**Status:** `alpha-active`  
**Source of truth for visual system:** [aoa.capital](https://aoa.capital) main site (`aoa-research/aoa-capital`)  
**Surface:** `apps/web` public player site (`fizzranked.com`)

This document locks the consumer frontend to the AOA Capital design language, recolored and branded for FizzRanked. It does not reopen product scope from [PRD-PLATFORM-MVP.md](PRD-PLATFORM-MVP.md).

## 1. Borrow from AOA Capital (do not invent a third system)

| Primitive | AOA Capital | FizzRanked adaptation |
|---|---|---|
| Display type | Bebas Neue, uppercase, tight leading | Same |
| Body type | Inter 400–900 | Same |
| Near-black field | `#07090d` page / `#121c2b` panels | Same base |
| Stone / paper (scrolled chrome) | `#f2f0ea` / `#fbfaf6` | Same for scrolled nav |
| Hard offset shadow | `Npx Npx 0 rgba(18,28,43,…)` | Same |
| Nav | Fixed centered bar, transparent → frosted paper on scroll | Same behavior |
| Hero | Centered Bebas stack + kicker + lede | Copy for invite/play product |
| Doors | 2-up bordered panels, “Go →” footer | Play doors (invite / account) |
| Contact strip | Border panel + mailto CTA | `business@fizzranked.com` |
| Marquee tape | Uppercase micro labels | Product + social handles |
| Signal field | Canvas strands converging on hero | Cyan-biased Fizz field |
| Motion | Typed hero, logo breath, tape scroll, reduced-motion safe | Same rules |

## 2. Token set (`apps/web`)

CSS variables live on `:root` in `apps/web/app/globals.css`.

| Token | Value | Role |
|---|---|---|
| `--aoa-blue` | `#121c2b` | Primary fill, scrolled CTA |
| `--aoa-ink` | `#0b0e13` | Deep ink |
| `--aoa-stone` | `#f2f0ea` | Scrolled surfaces |
| `--aoa-paper` | `#fbfaf6` | Frosted nav |
| `--aoa-white` | `#ffffff` | Hero type / light CTA |
| `--aoa-max` | `1180px` | Content rail |
| `--fizz-cyan` | `#3df0ff` | Brand accent (FR bubble glow) |
| `--fizz-field` | `#07090d` | Full-bleed marketing background |

Accent rule: cyan is sparse — active underlines, focus rings, field particle tint, logo glow. Do not flood panels with cyan gradients.

## 3. Brand & contact

| Layer | Value |
|---|---|
| Public name | **FizzRanked** |
| Wordmark stack | `FIZZ` / `Ranked` (Bebas + small caps subtitle) |
| Mark | `/brand/fr-bubble.png` |
| Business email | `business@fizzranked.com` |
| TikTok | [@fizzranked](https://www.tiktok.com/@fizzranked) |
| Instagram | [@fizzranked](https://www.instagram.com/fizzranked) |
| YouTube | [@fizzranked](https://www.youtube.com/@fizzranked) |

## 4. Page composition (marketing home)

```text
[ FizzField canvas + veil ]
[ SiteNav — brand | Home Invited Runs Profile | Subscribe ]
[ Hero — kicker · stacked display · lede ]
[ Newsletter panel — email sign-up + private-invite link ]
[ Doors — Invited · Account ]
[ Contact — email panel ]
[ Socials row ]
[ Marquee tape ]
[ Legal line ]
```

Inner app routes (`/invited`, `/runs`, `/profile`, `/c/*`, auth) reuse the same nav + token shell with a dark app stage, not the light grey MVP shell.

## 4b. Newsletter CTA primitive

Marketing home primary CTA is email subscribe (not an invite paste field).

| Layer | Spec |
|---|---|
| Panel | `min(560px, 100% − 48px)`, `padding 24px`, `border 1px rgba(255,255,255,.12)`, `background rgba(18,28,43,.62)`, hard `8px 8px 0` shadow, `backdrop-filter blur(8px)`, border transition 240ms |
| Eyebrow | “Newsletter” label with 28×1px cyan rule (kicker pattern) |
| Row | CSS grid: `1fr auto` ≥640px; single column below (full-width button on narrow) |
| Input | `min-height 52px`, dark fill, cyan focus ring; error border `#ff8a7a` |
| Button | Global `.aoa-button--primary`; `min-width 150px` desktop; label “Sending…” while busy |
| Microcopy | Launch news, charts, invite drops; unsubscribe anytime |
| Honeypot | `company` field off-screen (not `display:none`); always sent in JSON |

**State machine:** `idle` → `submitting` → `success` \| `error` (with API or client error code). Client pre-check: trimmed email must contain `@` and `.` in domain before POST. On error, keep email value and refocus input. Success replaces form body: Bebas “You are in.” + inbox line + `Follow @fizzranked` → `#contact`.

**API:** `POST /api/subscribe` — JSON `{ email, source: 'web-home' \| 'web-nav' \| 'web-footer', company }`. Responses: `200 {ok:true}`; `400` invalid_email/bad_request; `429` rate_limited; `403` forbidden; `500` server_error. Network/abort → server_error. 10s `AbortController` timeout.

**A11y:** `aria-label` on form; `htmlFor` on eyebrow; `role="status"` / `aria-live="polite"` on success; `role="alert"` on errors; `aria-busy` on submit; `aria-invalid` when errored.

**Motion:** Success panel border shifts to cyan tint; body entrance `opacity` + `translateY(8px→0)` 360ms; disabled under `prefers-reduced-motion`.

## 5. Motion budget (ship ≥ 3)

1. Field strand animation (canvas; pause under `prefers-reduced-motion`)
2. Hero kicker/lede fade-in
3. Door hover lift + logo breath on brand mark
4. Marquee tape loop

## 6. Anti-patterns

- Do not reintroduce the pre-redesign light `#f6f7f8` card UI as the marketing frame
- Do not use Inter/Roboto as display; display is Bebas Neue only
- No purple-indigo marketing gradients; no cream+serif+terracotta collage
- No inset hero media cards; hero is full-bleed field + type
- Cards are for interactive app lists only (runs, invites), still on the AOA dark panel language

## 7. Implementation map

| File | Owns |
|---|---|
| `apps/web/app/globals.css` | Tokens, nav, buttons, app-stage forms |
| `apps/web/app/home.module.css` | Marketing home composition |
| `apps/web/components/SiteNav.tsx` | AOA-style fixed nav + mobile overlay |
| `apps/web/components/FizzField.tsx` | Signal-field canvas (AOA CapitalField lineage) |
| `apps/web/components/PageShell.tsx` | App routes shell |
| `apps/web/app/page.tsx` | Marketing home |
| `apps/web/components/NewsletterForm.tsx` | Subscribe state machine + API client |
| `apps/web/components/newsletter-form.module.css` | Newsletter panel styles |
| `apps/web/app/api/subscribe/route.ts` | Subscribe POST handler |

## 8. Deploy note

Vercel project builds `apps/web` from the monorepo (`rootDirectory: apps/web`, pnpm workspace install from repo root). Apex `fizzranked.com` points at this project when DNS is attached.
