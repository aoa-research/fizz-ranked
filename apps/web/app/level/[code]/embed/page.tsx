import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LevelRuntime } from "@/components/level/LevelRuntime";
import { loadFizzProjServer } from "@/lib/fizzproj/loadFizzProjServer";
import { resolveWebLevel } from "@/lib/levels/registry";
import {
  LEVEL_PLAYER_COOKIE,
  resolvePlayerName,
} from "@/lib/levelPlayerName";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{
    useri?: string;
    user?: string;
    userid?: string;
  }>;
};

/** Bare player for iframes — same runtime, no marketing chrome. */
export default async function LevelEmbedPage({ params, searchParams }: Props) {
  const { code } = await params;
  const sp = await searchParams;
  const cookieStore = await cookies();
  const playerName = resolvePlayerName({
    query: {
      useri: sp.useri,
      user: sp.user,
      userid: sp.userid,
    },
    cookieValue: cookieStore.get(LEVEL_PLAYER_COOKIE)?.value,
  });
  const entry = resolveWebLevel(code);
  if (!entry) notFound();

  try {
    await loadFizzProjServer(entry.bundleBase, entry.projectFile);
  } catch {
    notFound();
  }

  return <LevelRuntime entry={entry} embed playerName={playerName} />;
}