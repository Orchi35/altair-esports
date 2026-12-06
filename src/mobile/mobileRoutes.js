import { CLUB_VIEWS, getClubViewFromHash, getRoutePath } from "../app/routes.js";
import { getMatchCenterTabFromHash } from "../features/match-center/matchCenterNavigation.js";
import { MATCH_VIEWS } from "../features/match-center/matchViews.js";

export { CLUB_VIEWS };

export const MOBILE_TABS = Object.freeze(["home", "matches", "squad", "play", "club"]);

const TAB_BY_ROUTE = Object.freeze({
  home:"home",
  matches:"matches",
  "match-detail":"matches",
  squad:"squad",
  "player-detail":"squad",
  play:"play",
  penalty:"play",
  builder:"play",
  club:"club",
  honours:"club",
  partnerships:"club",
});

// Routes that are not a tab root go back to the root of their tab.
const BACK_ROUTE = Object.freeze({
  "match-detail":"matches",
  "player-detail":"squad",
  penalty:"play",
  builder:"play",
  honours:"club",
  partnerships:"club",
});

// Home sections that moved into the Club tab on phones.
const LEGACY_HOME_VIEW = Object.freeze({ "#jersey":"kit", "#identity":"story", "#broadcast":"follow" });

export function getMobileTab(routeName) {
  return TAB_BY_ROUTE[routeName] || "home";
}

export function getMobileBackHref(route) {
  // A club story or kit view goes back to the club root; the follow hash is an anchor on the root itself.
  const target = BACK_ROUTE[route?.name] || (route?.name === "club" && isMobileViewHash(route) ? "club" : null);
  return target ? getRoutePath(target, route.locale) : null;
}

export const getClubView = getClubViewFromHash;

export function getMobileLegacyRedirect(route, hash) {
  if (route?.name !== "home") return null;
  const view = LEGACY_HOME_VIEW[String(hash || "").toLowerCase()];
  return view ? `${getRoutePath("club", route.locale)}${CLUB_VIEWS[route.locale][view]}` : null;
}

// The phone Matches view a hash selects, read the way the desktop match centre reads it (so the legacy
// #matches opens results). #playoffs and other hashes select no phone view.
export function getMatchesViewFromHash(hash) {
  const tab = getMatchCenterTabFromHash(hash);
  return MATCH_VIEWS.includes(tab) ? tab : null;
}

// A view hash chooses a screen; it is not an anchor, so arriving with one starts at the top or at the tab's
// remembered position. On matches that is a competition view; on club the story and kit views. The club
// follow hash stays an anchor that scrolls to its block.
export function isMobileViewHash(route) {
  if (route?.name === "matches") return getMatchesViewFromHash(route.hash) !== null;
  if (route?.name === "club") {
    const view = getClubView(route.hash);
    return view === "story" || view === "kit";
  }
  return false;
}

/** The site has two languages: a tap on the top bar's language button always goes to the other one. */
export const otherLanguage = (locale) => (locale === "en" ? "tr" : "en");
