/** Minimal fizz-devstudio-project-2 shape for web runtime (not exhaustive). */

export type Rational = { num: number; den: number };

export type FizzProjNote = {
  id: number;
  voice: number;
  group: number;
  pitch: number;
  velocity: number;
  muted: boolean;
  performedMs: number | null;
  writtenStart: Rational;
  writtenLen: Rational;
};

export type FizzProjGroup = {
  id: number;
  start: Rational;
  span: Rational;
  actual: number;
  normal: number;
  parent: number | null;
};

export type FizzProjDocument = {
  schema: string;
  media: {
    video?: { path?: string; sha256: string; size_bytes: number };
    midi?: { path?: string; sha256: string; size_bytes: number };
  };
  project: {
    notes: FizzProjNote[];
    groups: FizzProjGroup[];
    tempo: {
      firstBeatMs: number;
      segments: { at: Rational; usPerQuarter: number }[];
    };
    meters: { atBar: number; num: number; den: number }[];
    voices: { id: number; name: string }[];
  };
};