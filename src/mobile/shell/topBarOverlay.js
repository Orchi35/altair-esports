import { createContext, useContext, useEffect } from "react";

export const TopBarOverlayContext = createContext({ overlay:false, setOverlay:() => {} });

export function useTopBarOverlay() {
  return { overlay:useContext(TopBarOverlayContext).overlay };
}

// For a hero: clear while any of it is still below the bar's bottom edge, solid once it is all behind the bar.
// enabled says whether the hero is rendered now, so a hero that comes and goes (Squad's, by league) is observed again.
export function useHeroOverlay(ref, enabled = true) {
  const { setOverlay } = useContext(TopBarOverlayContext);
  useEffect(() => {
    const element = enabled ? ref.current : null;
    if (!element || typeof IntersectionObserver !== "function") return undefined;
    const bar = document.querySelector(".m-topbar");
    const barHeight = Math.round(bar?.getBoundingClientRect().height || 0);
    const observer = new IntersectionObserver(
      ([entry]) => setOverlay(entry.isIntersecting),
      { rootMargin:`-${barHeight}px 0px 0px 0px`, threshold:0 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      setOverlay(false);
    };
  }, [ref, setOverlay, enabled]);
}
