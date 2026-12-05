import { NotFoundPage } from "../features/not-found/NotFoundPage.jsx";
import {
  BuilderPage,
  HonoursPage,
  MatchDetailPage,
  MatchesPage,
  PartnershipsPage,
  PenaltyPage,
  PlayerDetailPage,
  SquadPage,
} from "./lazyPages.js";

// A builder link names its build by path (/b/:id) or, in older links, by the #b= hash.
function getBuilderShareId(route) {
  return route.shareId ?? (route.hash.startsWith("#b=") ? route.hash.slice(3) : null);
}

// The page a route opens, with the props it needs. Shared by the desktop site and the phone shell, so both open the
// same page with the same data; a route with no page, or one that is not found, opens the not-found page. The lazy
// pages need a Suspense boundary above this.
export function RoutePage({ route, copy, matchCenter, refetch, retryWaitSeconds, isRetryCoolingDown }) {
  const pageProps = { copy, lang:route.langCode, locale:route.locale };
  if (route.isNotFound) return <NotFoundPage copy={copy} locale={route.locale}/>;
  switch (route.name) {
    case "penalty":
    case "play":
      return <PenaltyPage {...pageProps}/>;
    case "builder":
      return <BuilderPage {...pageProps} key={`${route.pathname}${route.hash}`} shareId={getBuilderShareId(route)}/>;
    case "matches":
      return <MatchesPage {...pageProps} matchCenter={matchCenter} refetch={refetch} retryWaitSeconds={retryWaitSeconds} isRetryCoolingDown={isRetryCoolingDown}/>;
    case "match-detail":
      return <MatchDetailPage {...pageProps} slug={route.slug} matchCenter={matchCenter} refetch={refetch}/>;
    case "squad":
      return <SquadPage {...pageProps}/>;
    case "player-detail":
      return <PlayerDetailPage {...pageProps} slug={route.slug}/>;
    case "honours":
      return <HonoursPage {...pageProps}/>;
    case "partnerships":
      return <PartnershipsPage {...pageProps}/>;
    default:
      return <NotFoundPage copy={copy} locale={route.locale}/>;
  }
}
