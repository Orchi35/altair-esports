import { lazy, Suspense } from "react";
import { useIsMobileLayout } from "../mobile/useIsMobileLayout.js";
import DesktopApp from "./DesktopApp.jsx";

const MobileApp = lazy(() => import("../mobile/MobileApp.jsx"));

export default function App() {
  const isMobile = useIsMobileLayout();
  if (!isMobile) return <DesktopApp/>;
  return (
    <Suspense fallback={null}>
      <MobileApp/>
    </Suspense>
  );
}
