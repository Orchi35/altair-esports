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
import { MobilePlayer } from "./player/MobilePlayer.jsx";
import { MobileSquad } from "./squad/MobileSquad.jsx";
import { MobileTabBar } from "./shell/MobileTabBar.jsx";
import { MobileTopBar } from "./shell/MobileTopBar.jsx";
import { TopBarOverlayProvider } from "./shell/TopBarOverlayProvider.jsx";
import { useTopBarOverlay } from "./shell/topBarOverlay.js";
import { isKeyboardOpen } from "./shell/keyboard.js";

const TAB_ROOTS = new Set(["home", "matches", "squad", "play", "club"]);
// Tab roots that open on a full-bleed hero: their title lives in the hero, so the bar shows only the crest.
const HERO_ROOTS = new Set(["home", "squad", "play", "club"]);

// The bar reads whether a hero is under it from the overlay context the screens report to.
function ShellTopBar(props) {
  const { overlay } = useTopBarOverlay();
  return <MobileTopBar {...props} overlay={overlay}/>;
}

// A route key is path, query and hash; the part before the hash says which page it is.
const pathOf = (key) => String(key).split("#")[0];

// A VPG player opens the phone's own profile; archive players keep the reused desktop page.
const VPG_PLAYER = /^vpg-[1-9]\d{0,9}$/;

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
  const pendingRestore = useRef(null);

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

  // Remember where each tab root was scrolled; detail pages are not remembered. While a restore is still waiting
  // for its screen to grow, the scroll events it causes are not recorded, so a clamped position never replaces
  // the remembered one.
  useEffect(() => {
    const onScroll = () => {
      const current = scrollContext.current;
      if (current.isTabRoot && !pendingRestore.current) scrollByTab.current.set(current.tab, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive:true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A restore that the screen was too short for is applied again as the screen grows (data arriving), until it
  // fits. Anything the reader does first (scroll, tap, key) takes over and the restore is dropped.
  useEffect(() => {
    const dropRestore = () => { pendingRestore.current = null; };
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"];
    inputs.forEach((type) => window.addEventListener(type, dropRestore, { capture:true, passive:true }));
    let observer = null;
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(() => {
        const pending = pendingRestore.current;
        const current = scrollContext.current;
        if (!pending || !current.isTabRoot || current.tab !== pending.tab) return;
        window.scrollTo({ top:pending.top, behavior:"instant" });
        if (window.scrollY >= pending.top - 1) pendingRestore.current = null;
      });
      observer.observe(document.body);
    }
    return () => {
      inputs.forEach((type) => window.removeEventListener(type, dropRestore, { capture:true }));
      observer?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    scrollContext.current = { tab, isTabRoot };
    const previousKey = previousRouteKey.current;
    if (previousKey === route.key) return;
    previousRouteKey.current = route.key;
    pendingRestore.current = null;
    // A hash is an anchor, except the matches and club view hashes, which only pick a view. On a tab root an anchor
    // keeps its own position (club #takip scrolls to its block). On any other route an anchor within the same page
    // is left to useHashAnchorScroll; arriving on a new page always starts at the top, and useHashAnchorScroll then
    // moves to the anchor if the page has one (the profile #nex hash only picks a league and names no element).
    const anchor = Boolean(route.hash) && !viewHash;
    if (anchor && TAB_ROOTS.has(route.name)) return;
    if (anchor && pathOf(previousKey) === pathOf(route.key)) return;
    const top = isTabRoot ? scrollByTab.current.get(tab) ?? 0 : 0;
    // "instant", not "auto": global.css sets html{scroll-behavior:smooth}, which "auto" would follow, and a
    // restored position must be in place before the screen reads it.
    window.scrollTo({ top, behavior:"instant" });
    if (window.scrollY < top - 1) pendingRestore.current = { tab, top };
  }, [isTabRoot, route.hash, route.key, route.name, tab, viewHash]);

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
  const pageTitles = {
    penalty:locale === "tr" ? "Penaltı Arena" : "Penalty Arena",
    builder:"FC27 Builder",
    partnerships:locale === "tr" ? "İş Birlikleri" : "Partnerships",
    honours:locale === "tr" ? "Başarılar" : "Honours",
    "match-detail":locale === "tr" ? "Maç Detayı" : "Match Details",
    "player-detail":locale === "tr" ? "Oyuncu Profili" : "Player Profile",
  };
  const title = route.isNotFound ? null : (pageTitles[route.name] ?? copy.tabs[tab]);
  // Penalty Arena is game mode: the tab bar steps aside so the game keeps its own phone layout; the back arrow stays.
  const gameMode = route.name === "penalty";
  const heroRoot = isTabRoot && HERO_ROOTS.has(route.name);
  // Squad has no picture hero, only its own title band, so its bar starts and stays solid; it is a hero root only so
  // the bar does not repeat the title the band already shows.
  const overlayGuess = heroRoot && route.name !== "squad";

  return (
    <div className={`m-app${keyboardOpen ? " m-app--keyboard" : ""}${gameMode ? " m-app--game" : ""}`}>
      <a className="skip-link" href="#main-content">{copy.skip}</a>
      <TopBarOverlayProvider initial={overlayGuess} resetKey={route.key}>
      <ShellTopBar title={heroRoot ? null : title} wordmark={heroRoot ? route.name === "home" : !title} backHref={backHref} locale={locale} copy={copy} onLanguageChange={switchLocale}/>
      {route.name === "home" ? <MobileHome locale={locale}/>
        : route.name === "matches" ? <MobileMatches locale={locale} hash={route.hash} matchCenter={matchCenter}/>
          : route.name === "squad" ? <MobileSquad locale={locale}/>
            : route.name === "play" ? <MobilePlay locale={locale}/>
              : route.name === "club" ? <MobileClub locale={locale} hash={route.hash}/>
                : route.name === "player-detail" && VPG_PLAYER.test(route.slug || "") ? <MobilePlayer key={route.slug} locale={locale} id={route.slug.slice(4)}/>
                : <ReusedPage route={route} matchCenter={matchCenter} refetch={refetchMatchCenter}/>}
      </TopBarOverlayProvider>
      <MobileTabBar
        active={route.isNotFound ? null : tab}
        current={isTabRoot ? "page" : "true"}
        locale={locale}
        copy={copy}
        onSelect={handleTabSelect}
      />
    </div>
  );
}
