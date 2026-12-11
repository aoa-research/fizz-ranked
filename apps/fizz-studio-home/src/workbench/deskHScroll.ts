/** Map vertical wheel to horizontal scroll on timeline / active-measure strips. */
export function wheelToHorizontalScroll(
  el: HTMLElement,
  e: { deltaX: number; deltaY: number; preventDefault(): void },
): void {
  const dy = e.deltaY;
  const dx = e.deltaX;
  if (Math.abs(dy) <= Math.abs(dx)) return;
  if (el.scrollWidth <= el.clientWidth) return;
  e.preventDefault();
  el.scrollLeft += dy;
}
