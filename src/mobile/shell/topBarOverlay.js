import { createContext, useContext, useEffect } from "react";

export const TopBarOverlayContext = createContext({ overlay:false, setOverlay:() => {} });

export function useTopBarOverlay() {
  return { overlay:useContext(TopBarOverlayContext).overlay };
}

// For a hero: clear while any of it is still below the bar's bottom edge, solid once it is all behind the bar.
export function useHeroOverlay(ref) {
  const { setOverlay } = useContext(TopBarOverlayContext);
  useEffect(() => {
    const element = ref.current;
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
  }, [ref, setOverlay]);
}
