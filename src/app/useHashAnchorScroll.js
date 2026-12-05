import { useEffect } from "react";

// A content page opened on a hash scrolls to its anchor once the lazy page has mounted: once on the next frame and
// again after the content settles. A hash that does not decode, or names no element, scrolls nowhere.
export function useHashAnchorScroll(route, { enabled }) {
  useEffect(() => {
    if (!enabled || !route.hash) return undefined;
    let targetId;
    try {
      targetId = decodeURIComponent(route.hash.slice(1));
    } catch {
      return undefined;
    }
    const scrollToTarget = () => document.getElementById(targetId)?.scrollIntoView({ block:"start" });
    const frame = window.requestAnimationFrame(scrollToTarget);
    const settleTimer = window.setTimeout(scrollToTarget, 180);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [enabled, route.hash, route.key]);
}
