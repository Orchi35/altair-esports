import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RoutePage } from "../app/RoutePage.jsx";
import { useHashAnchorScroll } from "../app/useHashAnchorScroll.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { useLocaleRoute } from "../hooks/useLocaleRoute.js";
import { useMatchCenterData } from "../hooks/useMatchCenterData.js";
import { getMessages } from "../i18n/messages.js";
import { getRouteSeo } from "../seo/seo.js";
import "../design/atlas.css";
import "./mobile-app.css";
import { LegacyPage } from "./LegacyPage.jsx";
import { getMobileBackHref, getMobileLegacyRedirect, getMobileTab, isMobileViewHash } from "./mobileRoutes.js";
import { getMobileCopy } from "./mobileCopy.js";
import { MobileClub } from "./club/MobileClub.jsx";
import { MobileHome } from "./home/MobileHome.jsx";
import { MobileMatches } from "./matches/MobileMatches.jsx";
import { MobilePlay } from "./play/MobilePlay.jsx";
import { MobileSquad } from "./squad/MobileSquad.jsx";
import { MobileTabBar } from "./shell/MobileTabBar.jsx";
import { MobileTopBar } from "./shell/MobileTopBar.jsx";
import { isKeyboardOpen } from "./shell/keyboard.js";

const TAB_ROOTS = new Set(["home", "matches", "squad", "play", "club"]);

// Every route that is not a tab root opens its desktop page through the shared RoutePage, so it gets the same props
// as on the desktop site. None of these pages renders its own <main>, so the screen supplies it; each page brings its
// own h1. The site--<lang> class carries the letter-spacing the legacy styles read for that language.
function ReusedPage({ route, matchCenter, refetch }) {
  const messages = getMessages(route.langCode);
  return (
    <main className={`m-screen m-screen--legacy site--${route.locale}`} id="main-content" tabIndex="-1">
      <LegacyPage>
        <Suspense fallback={<p className="m-legacy-loading" role="status">{messages.pages.common.loading}</p>}>
          <RoutePage route={route} copy={messages} matchCenter={matchCenter} refetch={refetch}/>
        </Suspense>
      </LegacyPage>
    </main>
  );
}

export default function MobileApp() {
  const { route, navigate, switchLocale } = useLocaleRoute();
  const { data:matchCenter, refetch:refetchMatchCenter } = useMatchCenterData();
  const locale = route.locale;
  const copy = getMobileCopy(locale);
  const tab = getMobileTab(route.name);
  const viewHash = isMobileViewHash(route);
  // The club story and kit views are full screens of their own: they open at the top and do not overwrite the
  // position remembered for the club root.
  const isTabRoot = TAB_ROOTS.has(route.name) && !(route.name === "club" && viewHash);
  const backHref = getMobileBackHref(route);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const scrollByTab = useRef(new Map());
  const scrollContext = useRef({ tab, isTabRoot });
  const previousRouteKey = useRef(route.key);

  const matchDetailIsLoading = route.name === "match-detail" && matchCenter?.meta?.status === "loading";
  const routeSeo = useMemo(
    () => (matchDetailIsLoading ? null : getRouteSeo(route, { matchCenter })),
    [matchCenter, matchDetailIsLoading, route],
  );
  useDocumentMeta(routeSeo);

  useEffect(() => {
    const target = getMobileLegacyRedirect(route, route.hash);
    if (target) navigate(target, { replace:true });
  }, [navigate, route]);

  // Remember where each tab root was scrolled; detail pages are not remembered.
  useEffect(() => {
    const onScroll = () => {
      const current = scrollContext.current;
      if (current.isTabRoot) scrollByTab.current.set(current.tab, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive:true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    scrollContext.current = { tab, isTabRoot };
    if (previousRouteKey.current === route.key) return;
    previousRouteKey.current = route.key;
    // A hash is an anchor and keeps its own position, except the matches and club view hashes, which only pick a view.
    if (route.hash && !viewHash) return;
    const top = isTabRoot ? scrollByTab.current.get(tab) ?? 0 : 0;
    // "instant", not "auto": global.css sets html{scroll-behavior:smooth}, which "auto" would follow, and a
    // restored position must be in place before the screen reads it.
    window.scrollTo({ top, behavior:"instant" });
  }, [isTabRoot, route.hash, route.key, tab, viewHash]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const onResize = () => setKeyboardOpen(isKeyboardOpen(viewport.height, window.innerHeight));
    viewport.addEventListener("resize", onResize);
    return () => viewport.removeEventListener("resize", onResize);
  }, []);

  // A reused page that opens on a hash scrolls to its anchor, as on desktop. Tab roots handle their own hashes.
  useHashAnchorScroll(route, { enabled:!TAB_ROOTS.has(route.name) && !route.isNotFound });

  const handleTabSelect = useCallback((selected, event) => {
    if (selected === tab && isTabRoot) {
      event.preventDefault();
      window.scrollTo({ top:0, behavior:"instant" });
    }
  }, [isTabRoot, tab]);

  // A page that is not found belongs to no tab, so the bar shows the club mark rather than a tab name.
  const title = route.isNotFound ? null : copy.tabs[tab];
  // Penalty Arena is game mode: the tab bar steps aside so the game keeps its own phone layout; the back arrow stays.
  const gameMode = route.name === "penalty";

  return (
    <div className={`m-app${keyboardOpen ? " m-app--keyboard" : ""}${gameMode ? " m-app--game" : ""}`}>
      <a className="skip-link" href="#main-content">{copy.skip}</a>
      <MobileTopBar title={route.name === "home" ? null : title} backHref={backHref} locale={locale} copy={copy}/>
      {route.name === "home" ? <MobileHome locale={locale}/>
        : route.name === "matches" ? <MobileMatches locale={locale} hash={route.hash} matchCenter={matchCenter}/>
          : route.name === "squad" ? <MobileSquad locale={locale}/>
            : route.name === "play" ? <MobilePlay locale={locale}/>
              : route.name === "club" ? <MobileClub locale={locale} hash={route.hash} onLanguageChange={switchLocale}/>
                : <ReusedPage route={route} matchCenter={matchCenter} refetch={refetchMatchCenter}/>}
      <MobileTabBar active={tab} locale={locale} copy={copy} onSelect={handleTabSelect}/>
    </div>
  );
}
