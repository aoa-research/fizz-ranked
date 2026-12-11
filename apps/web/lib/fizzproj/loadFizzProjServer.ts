import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { FizzProjDocument } from "./types";
import { wrapLoaded, type LoadedLevel } from "./projectRuntime";

export async function loadFizzProjServer(
  bundleBase: string,
  projectFile: string,
): Promise<LoadedLevel> {
  const rel = bundleBase.replace(/^\//, "");
  const filePath = join(process.cwd(), "public", rel, projectFile);
  const raw = await readFile(filePath, "utf8");
  const doc = JSON.parse(raw) as FizzProjDocument;
  if (doc.schema !== "fizz-devstudio-project-2") {
    throw new Error(`unsupported schema: ${doc.schema}`);
  }
  return wrapLoaded(doc, bundleBase);
}