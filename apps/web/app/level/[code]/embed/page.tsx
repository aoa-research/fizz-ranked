import { notFound } from "next/navigation";
import { LevelRuntime } from "@/components/level/LevelRuntime";
import { loadFizzProjServer } from "@/lib/fizzproj/loadFizzProjServer";
import { resolveWebLevel } from "@/lib/levels/registry";

type Props = { params: Promise<{ code: string }> };

/** Bare player for iframes — same runtime, no marketing chrome. */
export default async function LevelEmbedPage({ params }: Props) {
  const { code } = await params;
  const entry = resolveWebLevel(code);
  if (!entry) notFound();

  try {
    await loadFizzProjServer(entry.bundleBase, entry.projectFile);
  } catch {
    notFound();
  }

  return <LevelRuntime entry={entry} embed />;
}