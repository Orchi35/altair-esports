import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { DeferredSection } from "../components/ui/DeferredSection.jsx";
import { COMPETITION_SEASONS } from "../config/competition.js";
import { LiveHero as Hero } from "../features/hero/LiveHero.jsx";
import { MatchCenter } from "../features/match-center/MatchCenter.jsx";
import { QuickTeamStatus } from "../features/match-center/QuickTeamStatus.jsx";
import { NotFoundPage } from "../features/not-found/NotFoundPage.jsx";
import { useLocaleRoute } from "../hooks/useLocaleRoute.js";
import { useMatchCenterData } from "../hooks/useMatchCenterData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { getMessages } from "../i18n/messages.js";
import { getRouteSeo } from "../seo/seo.js";
import "../styles/index.css";
import "../styles/brand-review.css";
import "../styles/match-arena.css";
import "../styles/match-center-redesign.css";
import "../styles/site-harmony.css";
import "../styles/roster-redesign.css";
import "../styles/motion.css";
import "../design/atlas.css";
import "../design/atlas-sections.css";
import "../design/sections/shell.css";
import "../design/sections/hero.css";
import "../design/sections/matches.css";
import "../design/sections/squad.css";
import "../design/sections/club.css";
import "../design/sections/community.css";
import "../design/brand-glow.css";
import { AppShell } from "./AppShell.jsx";
import { getRouteScrollTarget } from "./routes.js";
import { OBSERVED_SECTION_IDS } from "./sectionRegistry.js";

const JerseyShowcase = lazy(() => import("../features/jersey-showcase/JerseyShowcase.jsx").then((module) => ({ default:module.JerseyShowcase })));
const Squad = lazy(() => import("../features/squad/Squad.jsx").then((module) => ({ default:module.Squad })));
const ClubIdentity = lazy(() => import("../features/club-identity/ClubIdentity.jsx").then((module) => ({ default:module.ClubIdentity })));
const Honours = lazy(() => import("../features/honours/Honours.jsx").then((module) => ({ default:module.Honours })));
const PartnershipSection = lazy(() => import("../features/partnerships/PartnershipSection.jsx").then((module) => ({ default:module.PartnershipSection })));
const SocialHub = lazy(() => import("../features/social/SocialHub.jsx").then((module) => ({ default:module.SocialHub })));
const MatchesPage = lazy(() => import("../pages/matches/MatchesPage.jsx"));
const PenaltyPage = lazy(() => import("../pages/penalty/PenaltyPage.jsx"));
const BuilderPage = lazy(() => import("../pages/builder/BuilderEntry.jsx"));
const MatchDetailPage = lazy(() => import("../pages/matches/MatchDetailPage.jsx"));
const SquadPage = lazy(() => import("../pages/squad/SquadPage.jsx"));
const PlayerDetailPage = lazy(() => import("../pages/squad/PlayerDetailPage.jsx"));
const HonoursPage = lazy(() => import("../pages/honours/HonoursPage.jsx"));
const PartnershipsPage = lazy(() => import("../pages/partnerships/PartnershipsPage.jsx"));

function PageLoading({ copy }) {
  return <div className="route-loading" role="status"><span>{copy.pages.common.loading}</span></div>;
}

export default function AltairFC() {
  const [scrolled, setScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [sectionRevision, setSectionRevision] = useState(0);
  const { route, switchLocale } = useLocaleRoute();
  const previousRouteKeyRef = useRef(route.key);
  const {
    data:matchCenter,
    refetch:refetchMatchCenter,
    retryWaitSeconds,
    isRetryCoolingDown,
  } = useMatchCenterData();
  const activeLang = route.langCode;
  const copy = getMessages(activeLang);
  const showNotFound = route.isNotFound;
  const isHomepage = route.name === "home";
  const scrollTargetId = isHomepage && !route.hash ? null : getRouteScrollTarget(route, route.hash);
  const matchDetailIsLoading = route.name === "match-detail" && matchCenter?.meta?.status === "loading";
  const routeSeo = useMemo(
    () => (matchDetailIsLoading ? null : getRouteSeo(route, { matchCenter })),
    [matchCenter, matchDetailIsLoading, route],
  );
  useDocumentMeta(routeSeo);
  const handleDeferredReveal = useCallback(() => setSectionRevision((value) => value + 1), []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
      setShowBackToTop(window.scrollY > 720);
    };
    window.addEventListener("scroll", onScroll, { passive:true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isHomepage) return undefined;
    const sections = OBSERVED_SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length || !("IntersectionObserver" in window)) return undefined;

    // A callback only reports the sections whose crossing changed, and during smooth scrolling a
    // section on its way out can report last. So the latest state of every section is kept, and
    // the one covering most of the reading band wins (measured in pixels, not as a share of the
    // section, so tall sections are not penalised).
    const latest = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => latest.set(entry.target.id, entry));
        const visible = [...latest.values()]
          .filter((entry) => entry.isIntersecting && entry.target.isConnected)
          .sort((left, right) => right.intersectionRect.height - left.intersectionRect.height)[0];
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      {
        rootMargin:"-22% 0px -58% 0px",
        threshold:[0, 0.05, 0.2, 0.5, 0.8],
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHomepage, sectionRevision]);

  useEffect(() => {
    if (showNotFound || !isHomepage || !scrollTargetId) return undefined;
    const scrollToRoute = () => {
      document.getElementById(scrollTargetId)?.scrollIntoView({ block:"start" });
    };
    const frame = window.requestAnimationFrame(scrollToRoute);
    const settleTimer = window.setTimeout(scrollToRoute, 180);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [isHomepage, route.key, scrollTargetId, sectionRevision, showNotFound]);

  useEffect(() => {
    const routeChanged = previousRouteKeyRef.current !== route.key;
    previousRouteKeyRef.current = route.key;
    if (!routeChanged || route.hash) return;
    window.scrollTo({ top:0, behavior:"auto" });
  }, [route.key, route.hash]);

  useEffect(() => {
    if (showNotFound || isHomepage || !route.hash) return undefined;
    const targetId = decodeURIComponent(route.hash.slice(1));
    const scrollToTarget = () => document.getElementById(targetId)?.scrollIntoView({ block:"start" });
    const frame = window.requestAnimationFrame(scrollToTarget);
    const settleTimer = window.setTimeout(scrollToTarget, 180);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [isHomepage, route.hash, route.key, showNotFound]);

  let page = null;
  const pageProps = { copy, lang:activeLang, locale:route.locale };
  if (route.name === "penalty") page = <PenaltyPage {...pageProps}/>;
  if (route.name === "builder") page = <BuilderPage {...pageProps} key={`${route.pathname}${route.hash}`} shareId={route.shareId ?? (route.hash.startsWith('#b=') ? route.hash.slice(3) : null)}/>;
  if (route.name === "matches") page = <MatchesPage {...pageProps} matchCenter={matchCenter} refetch={refetchMatchCenter} retryWaitSeconds={retryWaitSeconds} isRetryCoolingDown={isRetryCoolingDown}/>;
  if (route.name === "match-detail") page = <MatchDetailPage {...pageProps} slug={route.slug} matchCenter={matchCenter} refetch={refetchMatchCenter}/>;
  if (route.name === "squad") page = <SquadPage {...pageProps}/>;
  if (route.name === "player-detail") page = <PlayerDetailPage {...pageProps} slug={route.slug}/>;
  if (route.name === "honours") page = <HonoursPage {...pageProps}/>;
  if (route.name === "partnerships") page = <PartnershipsPage {...pageProps}/>;

  return (
    <>
      <AppShell
        activeLang={activeLang}
        activeSection={isHomepage ? activeSection : route.sectionId}
        copy={copy}
        competitionUrl={COMPETITION_SEASONS.summer.url}
        competitionLabel={COMPETITION_SEASONS.summer.label[activeLang]}
        locale={route.locale}
        onLanguageChange={switchLocale}
        page={route.name}
        scrolled={scrolled}
        showBackToTop={showBackToTop}
      >
        {showNotFound ? (
          <NotFoundPage copy={copy} locale={route.locale}/>
        ) : isHomepage ? (
          <>
            <Hero copy={copy} lang={activeLang} locale={route.locale} matchCenter={matchCenter}/>
            <QuickTeamStatus lang={activeLang} copy={copy} matchCenter={matchCenter}/>
            <MatchCenter lang={activeLang} copy={copy} locale={route.locale} matchCenter={matchCenter} refetch={refetchMatchCenter} retryWaitSeconds={retryWaitSeconds} isRetryCoolingDown={isRetryCoolingDown}/>
            <DeferredSection active={scrollTargetId === "squad"} Component={Squad} componentProps={{ lang:activeLang, copy, locale:route.locale, compact:true }} id="squad" minHeight={{ desktop:"870px", mobile:"980px" }} onReveal={handleDeferredReveal}/>
            <DeferredSection active={scrollTargetId === "identity"} Component={ClubIdentity} componentProps={{ copy, locale:route.locale }} id="identity" minHeight={{ desktop:"850px", mobile:"1240px" }} onReveal={handleDeferredReveal}/>
            <DeferredSection active={scrollTargetId === "jersey"} Component={JerseyShowcase} componentProps={{ copy }} id="jersey" minHeight={{ desktop:"610px", mobile:"900px" }} onReveal={handleDeferredReveal}/>
            <DeferredSection active={scrollTargetId === "honours"} Component={Honours} componentProps={{ copy, locale:route.locale }} id="honours" minHeight={{ desktop:"875px", mobile:"850px" }} onReveal={handleDeferredReveal}/>
            <DeferredSection active={scrollTargetId === "sponsors"} Component={PartnershipSection} componentProps={{ copy, locale:route.locale }} id="sponsors" minHeight={{ desktop:"575px", mobile:"980px" }} onReveal={handleDeferredReveal}/>
            <DeferredSection active={scrollTargetId === "broadcast"} Component={SocialHub} componentProps={{ copy, locale:route.locale }} id="broadcast" minHeight={{ desktop:"705px", mobile:"975px" }} onReveal={handleDeferredReveal}/>
          </>
        ) : (
          <Suspense fallback={<PageLoading copy={copy}/>}>
            {page || <NotFoundPage copy={copy} locale={route.locale}/>}
          </Suspense>
        )}
      </AppShell>
      <Analytics />
    </>
  );
}
