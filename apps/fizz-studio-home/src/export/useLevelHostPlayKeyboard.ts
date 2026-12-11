import { useEffect } from "react";
import {
  notationPlayStore,
  useNotationPlay,
} from "../workbench/play/notationPlayStore";
import {
  triggerPlayRunAbort,
  triggerPlayRunRetry,
} from "../workbench/video/deskVideoFrameBridge";
import { shouldSuspendGlobalPlayKeys } from "../workbench/play/playKeyCapture";

/** Space → abort in-run; start / retry from lobby or after run ends. */
export function useLevelHostPlayKeyboard(frameReady: boolean): void {
  const open = useNotationPlay((s) => s.open);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (e.repeat) return;
      if (shouldSuspendGlobalPlayKeys(e)) return;
      const { open: o, phase: ph } = notationPlayStore.getState();
      if (!o) return;
      e.preventDefault();
      e.stopPropagation();
      if (
        ph === "countdown" ||
        ph === "playing" ||
        ph === "failing"
      ) {
        triggerPlayRunAbort();
        return;
      }
      if (!frameReady) return;
      triggerPlayRunRetry();
    };

    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, frameReady]);
}