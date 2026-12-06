import test from "node:test";
import assert from "node:assert/strict";
import { getLocalizedRoutePath, getRoutePath, resolveRoute } from "../src/app/routes.js";
import {
  CLUB_VIEWS,
  MOBILE_TABS,
  getClubView,
  getMobileBackHref,
  getMobileLegacyRedirect,
  getMatchesViewFromHash,
  getMobileTab,
  isMobileViewHash,
} from "../src/mobile/mobileRoutes.js";
import { buildPublicRouteCatalog } from "../src/seo/seo.js";

test("club and play routes resolve in both locales", () => {
  assert.equal(resolveRoute("/tr/kulup").name, "club");
  assert.equal(resolveRoute("/en/club").name, "club");
  assert.equal(resolveRoute("/tr/oyna").name, "play");
  assert.equal(getRoutePath("play", "en"), "/en/play");
});

test("every route maps to one of the five tabs", () => {
  assert.deepEqual([...MOBILE_TABS], ["home", "matches", "squad", "play", "club"]);
  const expected = {
    home:"home", matches:"matches", "match-detail":"matches", squad:"squad", "player-detail":"squad",
    play:"play", penalty:"play", builder:"play", club:"club", honours:"club", partnerships:"club",
    "not-found":"home",
  };
  for (const [name, tab] of Object.entries(expected)) assert.equal(getMobileTab(name), tab, name);
});

test("back target is the tab root for detail pages and null for tab roots", () => {
  assert.equal(getMobileBackHref(resolveRoute("/tr/maclar/match-vpg-1")), "/tr/maclar");
  assert.equal(getMobileBackHref(resolveRoute("/en/penalty")), "/en/play");
  assert.equal(getMobileBackHref(resolveRoute("/tr/basarilar")), "/tr/kulup");
  assert.equal(getMobileBackHref(resolveRoute("/tr/kadro")), null);
  assert.equal(getMobileBackHref({ ...resolveRoute("/tr/kulup"), hash:"#forma" }), "/tr/kulup");
  assert.equal(getMobileBackHref({ ...resolveRoute("/tr/kulup"), hash:"#takip" }), null);
  assert.equal(getMobileBackHref({ ...resolveRoute("/en/club"), hash:"#follow" }), null);
});

test("legacy home hashes land on the matching club view", () => {
  assert.equal(getMobileLegacyRedirect(resolveRoute("/tr"), "#jersey"), "/tr/kulup#forma");
  assert.equal(getMobileLegacyRedirect(resolveRoute("/tr"), "#identity"), "/tr/kulup#hikaye");
  assert.equal(getMobileLegacyRedirect(resolveRoute("/tr"), "#broadcast"), "/tr/kulup#takip");
  assert.equal(getMobileLegacyRedirect(resolveRoute("/en"), "#jersey"), "/en/club#kit");
  assert.equal(getMobileLegacyRedirect(resolveRoute("/tr"), "#main-content"), null);
  assert.equal(getMobileLegacyRedirect(resolveRoute("/tr/kadro"), "#jersey"), null);
});

test("club views are read from both locales' hashes", () => {
  assert.equal(getClubView("#forma"), "kit");
  assert.equal(getClubView("#story"), "story");
  assert.equal(getClubView("#takip"), "follow");
  assert.equal(getClubView("#nope"), null);
  assert.equal(CLUB_VIEWS.en.kit, "#kit");
});

test("language switch keeps the club view", () => {
  assert.equal(getLocalizedRoutePath(resolveRoute("/tr/kulup"), "en", "#forma"), "/en/club#kit");
  assert.equal(getLocalizedRoutePath(resolveRoute("/en/club"), "tr", "#story"), "/tr/kulup#hikaye");
  assert.equal(getLocalizedRoutePath(resolveRoute("/en/club"), "tr", ""), "/tr/kulup");
});

test("club and play are public, indexable routes", () => {
  const paths = buildPublicRouteCatalog().map(({ route }) => route.pathname);
  for (const path of ["/tr/kulup", "/en/club", "/tr/oyna", "/en/play"]) assert.ok(paths.includes(path), path);
});

test("matches view hashes pick a view instead of jumping to an anchor", () => {
  const matches = (hash) => ({ ...resolveRoute("/tr/maclar"), hash });
  for (const hash of ["#standings", "#fixtures", "#results", "#FIXTURES", "#matches"]) assert.equal(isMobileViewHash(matches(hash)), true, hash);
  for (const hash of ["", "#playoffs", "#main-content"]) assert.equal(isMobileViewHash(matches(hash)), false, hash || "no hash");
  assert.equal(isMobileViewHash({ ...resolveRoute("/en/matches"), hash:"#results" }), true);
  assert.equal(isMobileViewHash({ ...resolveRoute("/tr"), hash:"#standings" }), false, "only on the matches route");
});

test("the matches screen and the scroll rule read view hashes the same way", () => {
  assert.equal(getMatchesViewFromHash("#standings"), "standings");
  assert.equal(getMatchesViewFromHash("#fixtures"), "fixtures");
  assert.equal(getMatchesViewFromHash("#results"), "results");
  assert.equal(getMatchesViewFromHash("#matches"), "results", "the legacy hash opens results");
  assert.equal(getMatchesViewFromHash("#playoffs"), null, "playoffs is not a phone view");
  assert.equal(getMatchesViewFromHash(""), null);
  for (const hash of ["#standings", "#fixtures", "#results", "#matches", "#playoffs", "#main-content", ""]) {
    const route = { ...resolveRoute("/tr/maclar"), hash };
    assert.equal(isMobileViewHash(route), getMatchesViewFromHash(hash) !== null, hash || "no hash");
  }
});

test("club story and kit hashes are views; follow stays an anchor", () => {
  const club = (path, hash) => ({ ...resolveRoute(path), hash });
  for (const hash of ["#hikaye", "#forma", "#HIKAYE"]) assert.equal(isMobileViewHash(club("/tr/kulup", hash)), true, hash);
  for (const hash of ["#story", "#kit"]) assert.equal(isMobileViewHash(club("/en/club", hash)), true, hash);
  for (const hash of ["", "#takip", "#main-content"]) assert.equal(isMobileViewHash(club("/tr/kulup", hash)), false, hash || "no hash");
  assert.equal(isMobileViewHash(club("/en/club", "#follow")), false);
  assert.equal(isMobileViewHash(club("/tr/maclar", "#forma")), false, "club views only on the club route");
});

test("mobile CSS takes its colours from the Atlas tokens, with no literal colour values", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/mobile/mobile-app.css", import.meta.url), "utf8");
  assert.deepEqual(css.match(/rgba?\(|hsla?\(|#[0-9a-fA-F]{3,8}\b/g) ?? [], []);
});

test("mobile CSS sets no uppercase labels", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/mobile/mobile-app.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /text-transform:\s*uppercase/);
});

// Splits the stylesheet into what applies always and what applies under prefers-reduced-motion: reduce.
function reducedMotionSplit(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const inside = [];
  let outside = "";
  let cursor = 0;
  const opener = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/g;
  let match;
  while ((match = opener.exec(source))) {
    outside += source.slice(cursor, match.index);
    let depth = 1;
    let index = opener.lastIndex;
    while (depth > 0 && index < source.length) {
      if (source[index] === "{") depth += 1;
      if (source[index] === "}") depth -= 1;
      index += 1;
    }
    inside.push(source.slice(opener.lastIndex, index - 1));
    cursor = index;
    opener.lastIndex = index;
  }
  outside += source.slice(cursor);
  return { outside, inside:inside.join("\n") };
}

function selectorsWith(css, declaration) {
  const found = new Set();
  for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!declaration.test(rule[2])) continue;
    for (const selector of rule[1].split(",")) found.add(selector.trim().replace(/\s+/g, " "));
  }
  return found;
}

test("mobile CSS turns every animation off for reduced motion", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/mobile/mobile-app.css", import.meta.url), "utf8");
  const { outside, inside } = reducedMotionSplit(css);
  const animated = selectorsWith(outside, /(^|;|\s)animation(-name)?\s*:\s*(?!none\b)[^;]+/);
  const stopped = selectorsWith(inside, /(^|;|\s)animation\s*:\s*none\b/);
  assert.ok(animated.size >= 6, `the sheet and the Home entrance animate (found ${[...animated].join(", ")})`);
  for (const selector of animated) assert.ok(stopped.has(selector), `${selector} keeps animating under reduced motion`);
});
