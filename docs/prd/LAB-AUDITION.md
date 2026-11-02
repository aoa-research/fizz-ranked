# Lab audition

> **Archive notice — 1 November 2026:** `beta-archive`. This audio-research inspection surface is not the Alpha MIDI mapping editor. See [V1 Alpha](../alpha/MVP-V1-ALPHA.md).

How `fizz-lab` plays a transient so the hit, the red line, and the marker are the same moment. This page owns that desk. It does not retune the meter, the schema, or `archetype-2.fizz`.

The tape on the desk is `fizz-engine/out/archetype-2.fizz`. Bed 586 events, vocal 604, duration 105.38 s. Median gap inside one lane is about 166 ms. Minimum gap is about 124 ms. Those events stay. Nothing in this redo thins them onto 161.5 BPM.

## What is broken

The picture follows `video.currentTime`. The clicks follow a second clock: a Web Audio context, a 70 ms lookahead, and `Math.max(when, ac.currentTime + 0.001)`, which fires any late hit immediately. Hits pile up into a wash. The line on screen is a different time, so the wash has no relation to the ticks.

Both lanes play at once, about 11 hits a second. Lane gain sliders are gone, so bed and vocal have no volume of their own. The clip slider does not change them. The preset named ding is a 28 ms blip at 1568 Hz, the same family as the other ticks, so every choice is persistent clicking.

## Clock

One clock: `video.currentTime`, in milliseconds, `playheadMs`.

One pixel map: `x = tMs / 1000 * pxPerSec`. Waveform, ruler, markers, and the red line use it. After load and after every zoom, the waveform CSS width equals `durationSec * pxPerSec` within 1 px.

A hit fires in the frame the red line passes that marker. It starts now, in that frame. It is not scheduled ahead on `AudioContext.currentTime`. A seek, or a jump larger than 80 ms, plays nothing.

The marker that plays, and the marker that is drawn for that hit, is the event's `t_ms`. Residual, `snap_strength`, and `beat` stay in the inspector. They do not move the tick and they do not choose the click time. This replaces the Archetype 2 lab rule that drew a committed marker at `t_ms - residual_ms` when `snap_strength` is 1. That draw put the tick on the grid the ear was already hearing as 161 BPM.

## Lanes, volume, and the ding

Bed starts armed. Vocal starts silent. Each lane has its own arm control. The second lane sounds only after that control is turned on.

Each lane has its own volume slider, 0 to 1, default 0.7. It scales only that lane's hits. Moving it changes the next hit and the preview while playback continues. Mute clears the sound and leaves the slider where it is. The clip's volume and mute scale the movie only.

Presets stay `click`, `ding`, `wood`, `blip`, `hat`. They are not the same tick.

| Preset | What it is |
|--------|------------|
| click | noise tick, under 15 ms |
| wood | low knock, under 20 ms |
| blip | short square tone, under 20 ms |
| hat | bright noise, under 20 ms |
| ding | a pitched bell. Attack, then a decay that is still audible past 80 ms and finished by 140 ms. A listener who picks ding, with the clip muted, hears a ding on the preview. |

A ding that is another click is a failed preset. A wash of identical ticks, whatever the menu says, is a failed clock. On this tape the next event in the same lane is at least ~124 ms away, so a ding that ends by 140 ms finishes before that next marker. One hit per lane per frame: if two markers of one lane fall in the same frame, play the later one.

Choosing a preset plays one hit at that lane's volume and does not seek.

## Delete

In `fizz-lab` only: the lookahead (`horizon`, cursors, `acNow + delay`), the clamp that forces a late `when` onto `currentTime + 0.001`, and stereo pan as the way the lanes are told apart.

Do not edit `fizz-engine`, `fizz-format`, the theory, or the `.fizz`. No new packages.

## Agents

Composer 2.5. Lab repo only. Geometry lands first. Audition starts after the pixel check passes.

**Geometry.** One function owns `pxPerSec` and width. Wavesurfer zoom, scroll content, ruler, markers, and the playhead use it. The playhead is written on the element every frame from `playheadMs`. Done when a seek to a known `t_ms` puts the playhead on that marker within 2 px, at 160 px/s and again at 400 px/s, and the scrollbar width tracks the zoom.

**Audition.** Each frame, for each armed lane: if `playheadMs` advanced by 80 ms or less, play the marker with `t_ms` in `(previous, playheadMs]`, one hit, at that lane's current volume, starting now. Wire both lane sliders. Restore ding as the bell in the table. Done when the proof below passes.

## Proof

Mute the clip. Run this in the browser. A buzz, a 161 BPM pulse, or a hit while the line is between markers fails audition. A tick off the waveform time fails geometry. A ding that sounds like the click fails the preset. A lane slider that does not change that lane fails volume.

1. Pause. Click the bed marker at **81.27 ms**. Playhead and marker match within 2 px. `video.currentTime` is within 30 ms of 0.08127. One hit.
2. Arm bed only. Set bed volume to 0. Play across a stretch that contains bed events. Silence from the lane. Raise bed to 1. The same stretch is audible. Vocal stays silent. Vocal's slider, moved during that pass, does not change the bed hits.
3. Arm vocal only. Vocal's slider at 0 is silence. At 1, the hits are audible. Bed's slider does not change them.
4. With vocal armed and the clip muted, set the preset to ding and play one preview. It is a bell with a tail, not a click. Then play from 2.000 s to 5.000 s. The number of hits equals the number of vocal events with `t_ms` in `(2000, 5000]`, within 1.
5. Arm bed only, preset click. Play the same window. The count matches bed events in that window. The hits are ticks, and they are not the ding.
6. Watch one marker. The hit is in the frame the line touches it. The gap before the next marker of that lane is silent.
7. Zoom to 400 px/s, scroll, and repeat the pixel check.
