/** Public folder paths respect Vite `base` (e.g. `/studio-play/` on web host). */
export function publicUrl(pathFromPublicRoot: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const rel = pathFromPublicRoot.replace(/^\//, "");
  return `${base}${rel}`;
}