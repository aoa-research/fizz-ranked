# Play lifecycle SFX

| File | Role |
|------|------|
| `countdown-sequence.wav` | Full count-in (Mixkit 921) — **go / first note @ 3.0s** |
| `countdown-3.wav` | Legacy synthetic beeps (unused) |
| `go-horn.wav` | Fallback go if sequence missing |
| `note-miss.wav` | Note burn / judged miss (synthetic) |
| `run-fail-wrong.wav` | Wrong answer during slow-mo fail (Mixkit 3219) |
| `run-fail-suspense.wav` | Loop on try-again screen (Mixkit 942) |
| `run-fail.wav` | Legacy lose stinger (optional) |
| `run-win.wav` | Run complete — medieval fanfare (Mixkit 226) @ ~80% play bus |
| `countdown-beep.wav` | Legacy single beep (alias) |

Regenerate placeholders: `node scripts/gen-play-sfx.mjs` from `apps/fizz-studio-home`.

Replace with canonical Fizz branded assets when available; keep filenames stable or update `playRunSounds.ts`.