import { describe, expect, it } from "vitest";
import {
  EMPTY_MIDI_ONSETS,
  readMidiOnsetsMs,
  subscribeMidiOnsets,
} from "./midiOnsetsCache";

describe("midiOnsetsCache snapshots", () => {
  it("returns a stable empty array for useSyncExternalStore", () => {
    const a = readMidiOnsetsMs();
    const b = readMidiOnsetsMs();
    expect(a).toBe(EMPTY_MIDI_ONSETS);
    expect(b).toBe(EMPTY_MIDI_ONSETS);
    expect(a).toBe(b);
  });

  it("subscribe returns an unsubscribe", () => {
    const unsub = subscribeMidiOnsets(() => {});
    expect(typeof unsub).toBe("function");
    unsub();
  });
});
