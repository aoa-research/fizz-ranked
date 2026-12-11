/** SHA-256 of desk-only ASU kit clips under studio-home/public/media/asu — never web level video. */
/** Short desk placeholders — never auto-synced as web level video (source-clip is publish-only). */
export const DESK_KIT_VIDEO_SHA256 = new Set(
  [
    "3b1ff6e7f62d62b4ebd5fcfe340aa1608ff7f9a3db0cfe5c852831e2d97fd9d4", // polyrhythm-game-test-1.mov
    "22f1a0d8e327ef13f351ada794bc2521357ce3bb6afe4838dfd5e8360eb4b120", // asu-excerpt-proxy.mp4
  ].map((h) => h.toLowerCase()),
);

export function assertNotDeskKitVideo(hash, context) {
  const h = (hash ?? "").toLowerCase();
  if (!h) return;
  if (DESK_KIT_VIDEO_SHA256.has(h)) {
    throw new Error(
      `${context}: video is a desk ASU kit asset (sha256 ${h.slice(0, 12)}…). ` +
        "Publish your Studio export MP4/MOV — not apps/fizz-studio-home/public/media/asu/.",
    );
  }
}