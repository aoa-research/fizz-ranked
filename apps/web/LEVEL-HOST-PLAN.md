# Web level host (draft)

## Goal

Serve canonical **`fizz-devstudio-project-2`** bundles from `apps/web` at:

- `https://fizzranked.com/level/{code}` — full page
- `https://fizzranked.com/level/{code}/embed` — iframe shell

Rust studio stays local; this repo owns **static bundle + TS runtime**.

## Bundle layout (public)

```text
apps/web/public/levels/{code}/
  manifest.json          # fizz-web-level-bundle-0 (code, title)
  project.fizzproj       # canonical project JSON
  media/
    video.mp4            # same file as desk (or .mov)
```

Play chart = `view.studioHome` in `project.fizzproj` (makerDraft + markers). **No MIDI sidecar.**

Populate demo:

```bash
node scripts/publish-web-level.mjs asu-alpha ./export.fizzproj ./game.mp4
# or, after committing export under fixtures/web-levels/asu-alpha/:
pnpm web:sync-level-demo
```

## Registry

`lib/levels/registry.ts` maps `code` → `bundleBase` until Neon/API exists.

Add a level: copy bundle under `public/levels/…`, add registry entry, redeploy.

## Runtime

| Piece | Role |
|--------|------|
| `apps/fizz-studio-home` `/level-run` | **Real** notation play (board, modal, F/J, sync) |
| `apps/web/public/studio-play/` | Vite build of studio-home (`pnpm web:build-level-play`) |
| `components/level/LevelRuntime.tsx` | Full-height iframe → `/studio-play/level-run?bundle=…` |
| Publish → **Export .fizzproj** | `view.studioHome` = makerDraft + markers |

## Next (your adhoc layer)

- F/J WAV keys, judgment windows (lift from `fizz-studio-home` play stack)
- Prefer `performedMs` / compiled chart over `adhocNoteAbsMs`
- Upload flow: Publish → zip → R2; API returns `code`; drop static registry

## Extract later

- `packages/level-embed` — iframe URL + `postMessage`
- `packages/level-runtime` — if second host (e.g. `play.fizzranked.com`) splits from marketing site

## Vercel

`apps/web` already deploys marketing; `public/levels/**` ships with the build. Large video: R2 + manifest URL field (not committed).