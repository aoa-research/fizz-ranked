/** When false, global F/J handlers must not preventDefault (forms, share modal, etc.). */

export function isTextEntryElement(el: EventTarget | null | undefined): boolean {
  if (!(el instanceof Element)) return false;
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    return true;
  }
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  return Boolean(el.closest("[contenteditable=true]"));
}

/** True while level-host share UI or any modal text field should own the keyboard. */
export function shouldSuspendGlobalPlayKeys(e?: KeyboardEvent): boolean {
  if (typeof document === "undefined") return false;
  if (document.querySelector(".level-share-backdrop")) return true;
  if (document.querySelector(".level-lane-key-bind-backdrop")) return true;
  const active = document.activeElement;
  if (isTextEntryElement(active)) return true;
  if (e && isTextEntryElement(e.target)) return true;
  const path = e?.composedPath?.() ?? [];
  for (const node of path) {
    if (isTextEntryElement(node)) return true;
  }
  return false;
}