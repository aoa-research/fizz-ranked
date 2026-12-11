# Web level: asu-alpha

Web play uses **Studio export only** — not the IJ MIDI fixture.

## Bundle contents

| File | Source |
|------|--------|
| `project.fizzproj` | Desk **Publish → Export .fizzproj** (`view.studioHome` = makerDraft + measure markers / tape pads) |
| `media/video.mp4` (or `.mov`) | Same video as the desk composition |

## Publish to `apps/web/public/levels/asu-alpha/`

```bash
node scripts/publish-web-level.mjs asu-alpha path/to/export.fizzproj path/to/video.mp4
```

Or place `project.fizzproj` here **and** `media/video.mp4` (your export — never `public/media/asu/`) and run:

```bash
pnpm web:sync-level-demo
```

`pnpm web:sync-level-demo` no longer falls back to desk ASU kit clips.