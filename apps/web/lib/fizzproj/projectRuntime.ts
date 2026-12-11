import type { FizzProjDocument } from "./types";

export type LoadedLevel = {
  doc: FizzProjDocument;
  videoUrl: string | null;
  midiUrl: string | null;
  bundleBase: string;
};

function rat(r: { num: number; den: number }): number {
  return r.num / Math.max(1, r.den);
}

export function resolveBundleUrl(
  bundleBase: string,
  relPath: string | undefined,
): string | null {
  if (!relPath) return null;
  const clean = relPath.replace(/^\.\//, "");
  return `${bundleBase.replace(/\/$/, "")}/${clean}`;
}

export function wrapLoaded(
  doc: FizzProjDocument,
  bundleBase: string,
): LoadedLevel {
  return {
    doc,
    bundleBase,
    videoUrl: resolveBundleUrl(bundleBase, doc.media?.video?.path),
    midiUrl: null,
  };
}

export async function loadFizzProjFromBundle(
  bundleBase: string,
  projectFile: string,
): Promise<LoadedLevel> {
  const url = `${bundleBase.replace(/\/$/, "")}/${projectFile}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`fizzproj fetch failed: ${res.status} ${url}`);
  }
  const doc = (await res.json()) as FizzProjDocument;
  if (doc.schema !== "fizz-devstudio-project-2") {
    throw new Error(`unsupported schema: ${doc.schema}`);
  }
  return wrapLoaded(doc, bundleBase);
}

export function levelBpm(doc: FizzProjDocument): number {
  const us = doc.project.tempo.segments[0]?.usPerQuarter ?? 600_000;
  return 60_000_000 / us;
}

export function quarterNoteMs(doc: FizzProjDocument): number {
  const us = doc.project.tempo.segments[0]?.usPerQuarter ?? 600_000;
  return us / 1000;
}

/** Temporary onset projection — swap for delivery compile / WASM. */
export function adhocNoteAbsMs(doc: FizzProjDocument): {
  id: number;
  voice: number;
  absMs: number;
}[] {
  const qMs = quarterNoteMs(doc);
  const groupById = new Map(doc.project.groups.map((g) => [g.id, g]));

  return doc.project.notes
    .filter((n) => !n.muted)
    .map((note) => {
      if (note.performedMs != null && Number.isFinite(note.performedMs)) {
        return { id: note.id, voice: note.voice, absMs: note.performedMs };
      }
      const g = groupById.get(note.group);
      const barStart = g ? rat(g.start) : 0;
      const spanBars = g ? rat(g.span) : 1;
      const posInGroup = rat(note.writtenStart);
      const beats = barStart * 4 + posInGroup * spanBars * 4;
      return {
        id: note.id,
        voice: note.voice,
        absMs: beats * qMs,
      };
    })
    .sort((a, b) => a.absMs - b.absMs);
}