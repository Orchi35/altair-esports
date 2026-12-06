import { useEffect, useState } from "react";

export const MOBILE_LAYOUT_QUERY = "(max-width: 900px)";

const canMatch = () => typeof window !== "undefined" && typeof window.matchMedia === "function";

export function readMobileLayout() {
  return canMatch() ? window.matchMedia(MOBILE_LAYOUT_QUERY).matches : false;
}

// Calls onChange with the current layout now and whenever the 900 px query flips. Printing lays the page out at
// paper width, which can flip the query; those changes are ignored so the tree is not swapped (and its state lost)
// for a print, and the layout is read again once printing ends.
export function watchMobileLayout(onChange) {
  const layout = window.matchMedia(MOBILE_LAYOUT_QUERY);
  const print = window.matchMedia("print");
  const sync = () => {
    if (!print.matches) onChange(layout.matches);
  };
  sync();
  layout.addEventListener("change", sync);
  print.addEventListener("change", sync);
  return () => {
    layout.removeEventListener("change", sync);
    print.removeEventListener("change", sync);
  };
}

export function useIsMobileLayout() {
  const [isMobile, setIsMobile] = useState(readMobileLayout);

  useEffect(() => (canMatch() ? watchMobileLayout(setIsMobile) : undefined), []);

  return isMobile;
}
