import { CLUB_VIEWS, getClubViewFromHash, getRoutePath } from "../app/routes.js";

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
  // A club sub-view (kit, story, follow) goes back to the club root.
  const target = BACK_ROUTE[route?.name] || (route?.name === "club" && getClubViewFromHash(route.hash) ? "club" : null);
  return target ? getRoutePath(target, route.locale) : null;
}

export const getClubView = getClubViewFromHash;

export function getMobileLegacyRedirect(route, hash) {
  if (route?.name !== "home") return null;
  const view = LEGACY_HOME_VIEW[String(hash || "").toLowerCase()];
  return view ? `${getRoutePath("club", route.locale)}${CLUB_VIEWS[route.locale][view]}` : null;
}

// On the matches route these hashes choose a view (standings, fixtures, results); they are not anchors,
// so arriving with one starts at the top or at the tab's remembered position.
const MATCHES_VIEW_HASHES = new Set(["#standings", "#fixtures", "#results"]);

export function isMobileViewHash(route) {
  return route?.name === "matches" && MATCHES_VIEW_HASHES.has(String(route.hash || "").toLowerCase());
}
