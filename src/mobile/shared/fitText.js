import { useLayoutEffect } from "react";

// Each name gets its own size: its set size when it fits, and when a word is wider than its line (a long one-word
// handle), that size scaled down by exactly the overflow, so the name stays whole on its line. Names with spaces still
// wrap between words. Width scales with font size (letter-spacing is in em), so one measurement is exact.
export function fitText(element) {
  element.style.fontSize = "";
  const room = element.clientWidth;
  const wide = element.scrollWidth;
  if (room > 0 && wide > room + 1) {
    const size = parseFloat(getComputedStyle(element).fontSize);
    element.style.fontSize = `${Math.floor((size * room / wide) * 2) / 2}px`;
  }
}

// Fits the element now, again when the web font arrives, and again when its line's width changes.
export function useFitText(ref, text) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let live = true;
    const fit = () => { if (live) fitText(element); };
    fit();
    document.fonts?.ready?.then(fit);
    const parent = element.parentElement;
    let width = parent?.clientWidth;
    const observer = parent && typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      if (parent.clientWidth !== width) { width = parent.clientWidth; fit(); }
    }) : null;
    observer?.observe(parent);
    return () => { live = false; observer?.disconnect(); };
  }, [ref, text]);
}
