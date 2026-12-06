import { useCallback, useMemo, useState } from "react";
import { TopBarOverlayContext } from "./topBarOverlay.js";

// The top bar is clear while a screen's hero image is under it and turns into the solid night bar once the hero
// has scrolled away. `initial` is the guess for the first frame of a route (a screen known to open on a hero);
// the hero's own observer then keeps it right, including after a restored scroll offset. A value reported for an
// earlier route is ignored, so a new route always starts from its own guess.
export function TopBarOverlayProvider({ initial, resetKey, children }) {
  const [reported, setReported] = useState({ key:resetKey, overlay:initial });
  const overlay = reported.key === resetKey ? reported.overlay : initial;
  const setOverlay = useCallback((value) => setReported({ key:resetKey, overlay:value }), [resetKey]);
  const value = useMemo(() => ({ overlay, setOverlay }), [overlay, setOverlay]);
  return <TopBarOverlayContext.Provider value={value}>{children}</TopBarOverlayContext.Provider>;
}
