import type { CSSProperties } from "react";
import type { VideoFrameMode } from "./videoFrameStore";

const FRAME_AR = 16 / 9;

/** Inline plate sizing for the scaler box (desk + play modal). */
export function videoScaleBoxStyle(
  mode: VideoFrameMode,
  scalePct: number,
  srcW: number,
  srcH: number,
): CSSProperties {
  const srcAr = srcW / Math.max(1, srcH);
  if (mode === "contain") {
    if (srcAr >= FRAME_AR) {
      return {
        width: `${scalePct}%`,
        height: "auto",
        aspectRatio: `${srcW} / ${srcH}`,
        maxHeight: "100%",
      };
    }
    return {
      height: `${scalePct}%`,
      width: "auto",
      aspectRatio: `${srcW} / ${srcH}`,
      maxWidth: "100%",
    };
  }
  return {
    width: `${scalePct}%`,
    height: `${scalePct}%`,
  };
}