import { OG_SIZE } from "@/lib/levelOgLayout";
import { OG_FONT_FAMILY } from "@/lib/levelOgPalette";

let interBlack: ArrayBuffer | null = null;

async function loadInterBlack(): Promise<ArrayBuffer> {
  if (interBlack) return interBlack;
  const res = await fetch(
    "https://cdn.jsdelivr.net/fontsource/fonts/inter@5.0.8/latin-900-normal.woff",
  );
  if (!res.ok) {
    throw new Error(`og font fetch failed: ${res.status}`);
  }
  interBlack = await res.arrayBuffer();
  return interBlack;
}

export async function ogImageResponseOptions() {
  const data = await loadInterBlack();
  return {
    ...OG_SIZE,
    fonts: [
      {
        name: OG_FONT_FAMILY,
        data,
        weight: 900 as const,
        style: "normal" as const,
      },
    ],
  };
}