import { lazy, Suspense } from "react";
import { readMobileLayout, useIsMobileLayout } from "../mobile/useIsMobileLayout.js";
import DesktopApp from "./DesktopApp.jsx";

const loadMobileApp = () => import("../mobile/MobileApp.jsx");
// A phone needs the mobile shell for its first frame, so its chunk starts loading as this module loads rather
// than when App first renders. Desktops load it only if the window is later narrowed past 900 px.
const earlyMobileApp = readMobileLayout() ? loadMobileApp() : null;
const MobileApp = lazy(() => earlyMobileApp ?? loadMobileApp());

export default function App() {
  const isMobile = useIsMobileLayout();
  if (!isMobile) return <DesktopApp/>;
  return (
    <Suspense fallback={null}>
      <MobileApp/>
    </Suspense>
  );
}
