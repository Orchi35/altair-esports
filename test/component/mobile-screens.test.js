import assert from "node:assert/strict";
import os from "node:os";
import test, { after, before } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let vite;
let MobileTabBar;
let MobileTopBar;
let otherLanguage;
let getMobileCopy;
let MobileHomeView;
let MobileMatchesView;
let MobileSquadView;
let MobilePlayView;
let MobileClubView;
let getVerifiedHonours;
let PortraitFigure;

before(async () => {
  try {
    vite = await createServer({
      root:projectDirectory,
      configFile:false,
      cacheDir:path.join(os.tmpdir(), `altair-mobile-component-${process.pid}`),
      appType:"custom",
      plugins:[react()],
      optimizeDeps:{ noDiscovery:true },
      server:{ middlewareMode:true, hmr:false },
    });
    ({ MobileTabBar } = await vite.ssrLoadModule("/src/mobile/shell/MobileTabBar.jsx"));
    ({ MobileTopBar } = await vite.ssrLoadModule("/src/mobile/shell/MobileTopBar.jsx"));
    ({ otherLanguage } = await vite.ssrLoadModule("/src/mobile/mobileRoutes.js"));
    ({ getMobileCopy } = await vite.ssrLoadModule("/src/mobile/mobileCopy.js"));
    ({ MobileHomeView } = await vite.ssrLoadModule("/src/mobile/home/MobileHome.jsx"));
    ({ MobileMatchesView } = await vite.ssrLoadModule("/src/mobile/matches/MobileMatches.jsx"));
    ({ MobileSquadView } = await vite.ssrLoadModule("/src/mobile/squad/MobileSquad.jsx"));
    ({ MobilePlayView } = await vite.ssrLoadModule("/src/mobile/play/MobilePlay.jsx"));
    ({ MobileClubView } = await vite.ssrLoadModule("/src/mobile/club/MobileClub.jsx"));
    ({ getVerifiedHonours } = await vite.ssrLoadModule("/src/content/honours/index.js"));
    ({ PortraitFigure } = await vite.ssrLoadModule("/src/mobile/shared/Portrait.jsx"));
  } catch (error) {
    console.error("Mobile component test loader failed", error);
    await vite?.close();
    throw error;
  }
});

after(async () => {
  await vite?.close();
});

test("tab bar marks exactly one active tab and links to localized roots", () => {
  const copy = getMobileCopy("tr");
  const markup = renderToStaticMarkup(React.createElement(MobileTabBar, { active:"squad", locale:"tr", copy }));
  const hrefs = [...markup.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(hrefs, ["/tr", "/tr/maclar", "/tr/kadro", "/tr/oyna", "/tr/kulup"]);
  assert.equal((markup.match(/aria-current="page"/g) || []).length, 1);
  assert.match(markup, /aria-current="page"[^>]*href="\/tr\/kadro"|href="\/tr\/kadro"[^>]*aria-current="page"/);
});

test("tab bar marks a detail route's tab as current but not as the page, and no tab on a page outside the tabs", () => {
  const copy = getMobileCopy("tr");
  const detail = renderToStaticMarkup(React.createElement(MobileTabBar, { active:"squad", current:"true", locale:"tr", copy }));
  assert.equal((detail.match(/aria-current=/g) || []).length, 1);
  assert.match(detail, /aria-current="true"[^>]*href="\/tr\/kadro"|href="\/tr\/kadro"[^>]*aria-current="true"/);
  const notFound = renderToStaticMarkup(React.createElement(MobileTabBar, { active:null, locale:"tr", copy }));
  assert.equal((notFound.match(/aria-current=/g) || []).length, 0);
});

test("top bar shows back on detail pages and the mark on home", () => {
  const copy = getMobileCopy("tr");
  const detail = renderToStaticMarkup(React.createElement(MobileTopBar, { title:"Maçlar", backHref:"/tr/maclar", locale:"tr", copy }));
  assert.match(detail, /class="m-back"/);
  assert.match(detail, /href="\/tr\/maclar"/);
  const home = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, locale:"tr", copy }));
  assert.doesNotMatch(home, /m-back/);
  assert.match(home, /aria-label="ALTAIR eSports"/);
});

test("top bar and home use the current club crest and the metallic wordmark, not the old 3D logo", () => {
  const copy = getMobileCopy("tr");
  const home = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, locale:"tr", copy }));
  assert.match(home, /src="\/altair-crest-96\.webp"/);
  assert.match(home, /src="\/altair-wordmark\.svg"/);
  const root = renderToStaticMarkup(React.createElement(MobileTopBar, { title:"Kadro", locale:"tr", copy }));
  assert.match(root, /src="\/altair-crest-96\.webp"/);
  assert.doesNotMatch(root, /altair-wordmark/, "a tab root names its screen instead of the club");
  // Squad, Play and Club put their title in the hero; the bar keeps only the crest there.
  const heroRoot = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, wordmark:false, locale:"tr", copy }));
  assert.match(heroRoot, /src="\/altair-crest-96\.webp"/);
  assert.doesNotMatch(heroRoot, /altair-wordmark/, "only Home names the club in the bar");
  // The Home hero is the desktop hero's large brand logo in light (the bar keeps the small UI crest), not the old 3D logo.
  const screen = renderHome({ hero:null, lastResult:null, standing:null, status:"loading" });
  assert.doesNotMatch(screen, /logo-3d/);
  assert.match(screen, /src="\/altair-brand-logo-480\.webp"/);
});

const HOME_MATCH = {
  id:"vpg-1",
  homeTeam:{ id:"altair-esports", name:"ALTAIR eSports", shortName:"ALT" },
  awayTeam:{ id:"TSV-Buchbach", name:"TSV Buchbach", shortName:"TSV Buchbach" },
  startsAt:"2026-12-07T20:45:00.000Z",
  status:"scheduled",
  broadcastOnKickoff:true,
  competition:"VPG Elite B",
  timezone:"Europe/Istanbul",
};

function renderHome(props) {
  return renderToStaticMarkup(React.createElement(MobileHomeView, { locale:"tr", copy:getMobileCopy("tr"), ...props }));
}

test("home shows intro, join and meet actions before the match", () => {
  const markup = renderHome({
    hero:{ kind:"countdown", match:HOME_MATCH, startsAt:HOME_MATCH.startsAt, parts:{ days:2, hours:0, minutes:15, seconds:0 } },
    lastResult:{ opponent:"MBK FOLD", outcome:"W", score:{ own:2, other:1 } },
    standing:{ position:7, points:66, teams:26 },
    status:"live",
  });
  const join = markup.indexOf("Bize katıl");
  const meet = markup.indexOf("Bizi tanı");
  const next = markup.indexOf("Sıradaki maç");
  assert.ok(join >= 0 && meet >= 0 && next >= 0, "intro actions and next match are rendered");
  assert.ok(join < meet && meet < next, "join, then meet, then the next match");
  assert.match(markup, /<a[^>]*href="https:\/\/discord\.gg\/UdpZVu8FK"[^>]*target="_blank"|<a[^>]*target="_blank"[^>]*href="https:\/\/discord\.gg\/UdpZVu8FK"/);
  const buttons = [...markup.matchAll(/<a\b[^>]*class="([^"]*)"[^>]*>/g)]
    .filter((match) => /(^|\s)m-btn(\s|$)/.test(match[1]) && !/m-btn--outline/.test(match[1]));
  // One filled button on the first screen: joining, in the cover. Watching is the outline button in the match block.
  assert.equal(buttons.length, 1, "one filled button, in the cover");
  assert.match(buttons[0][0], /href="https:\/\/discord\.gg\/UdpZVu8FK"/);
  assert.match(markup, /<a[^>]*class="m-btn m-btn--outline m-next-watch"[^>]*href="https:\/\/www\.twitch\.tv\/altairespor"/);
  assert.match(markup, /Twitch’te izle|Twitch'te izle/);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.match(markup, /<main class="m-screen[^"]*" id="main-content" tabindex="-1"/i);
  assert.match(markup, /href="\/tr\/kulup"/);
  assert.match(markup, /href="\/tr\/maclar#standings"/);
});

test("home survives missing data", () => {
  const copy = getMobileCopy("tr");
  const markup = renderHome({ hero:{ kind:"no-match" }, lastResult:null, standing:null, status:"loading" });
  assert.doesNotMatch(markup, /undefined/);
  assert.doesNotMatch(markup, /NaN/);
  assert.ok(markup.includes(copy.home.loading), "shows the loading copy");
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
});

test("home moves the last result above the match only when nothing is scheduled", () => {
  const lastResult = { opponent:"MBK FOLD", outcome:"W", score:{ own:3, other:0 } };
  const order = (status) => {
    const markup = renderHome({ hero:{ kind:"no-match" }, lastResult, standing:null, status });
    return { last:markup.indexOf("Son maç"), next:markup.indexOf("Sıradaki maç") };
  };
  const ready = order("live");
  assert.ok(ready.last >= 0 && ready.last < ready.next, "no-match with data: last result comes first");
  for (const status of ["loading", "error", "unavailable"]) {
    const { last, next } = order(status);
    assert.ok(next >= 0 && next < last, `${status}: the match block keeps its place`);
  }
});

test("home says when the data was last verified, and keeps the line while loading", () => {
  const props = {
    hero:{ kind:"no-match" },
    lastResult:{ opponent:"MBK FOLD", outcome:"W", score:{ own:3, other:0 } },
    standing:{ position:7, points:66, teams:26 },
    updatedAt:"2026-12-05T21:19:45.259Z",
  };
  const stale = renderHome({ ...props, status:"stale" });
  assert.match(stale, /class="m-home-note m-home-note--stale"/);
  assert.match(stale, /Son doğrulanmış kayıt/);
  assert.match(stale, /<time dateTime="2026-12-05T21:19:45.259Z"|<time datetime="2026-12-05T21:19:45.259Z"/i);
  const staleEn = renderToStaticMarkup(React.createElement(MobileHomeView, { ...props, locale:"en", copy:getMobileCopy("en"), status:"stale" }));
  assert.match(staleEn, /Last verified <time[^>]*>[^<]+<\/time> UTC\+3/);
  const live = renderHome({ ...props, status:"live" });
  assert.match(live, /Güncellendi/);
  assert.doesNotMatch(live, /Son doğrulanmış kayıt/);
  const loading = renderHome({ ...props, updatedAt:null, status:"loading" });
  assert.match(loading, /class="m-home-note"/, "the line keeps its height before data arrives");
  assert.doesNotMatch(loading, /undefined|NaN|Invalid Date/);
});

const MATCH_ROWS = Array.from({ length:26 }, (_, index) => ({
  position:index + 1,
  name:index === 6 ? "ALTAIR eSports" : `Team ${index + 1}`,
  played:37, goalDifference:30 - index, points:98 - index, isAltair:index === 6,
  won:20, drawn:6, lost:11, goalsFor:null, goalsAgainst:null,
}));
const READY_STANDINGS = {
  status:"ready", stale:false, rows:MATCH_ROWS, matches:[],
  updatedAt:"2026-12-05T21:19:45.259Z", sourceUrl:"https://virtualprogaming.com/league/Elite-B",
};

function renderMatches(props) {
  return renderToStaticMarkup(React.createElement(MobileMatchesView, {
    locale:"tr", copy:getMobileCopy("tr"), competition:"vpg-elite", view:"standings", data:READY_STANDINGS,
    onCompetition:() => {}, onView:() => {}, ...props,
  }));
}

test("matches shows one picker and one segmented control", () => {
  const markup = renderMatches();
  assert.equal((markup.match(/class="m-picker"/g) || []).length, 1);
  assert.equal((markup.match(/class="m-seg m-seg--pills"/g) || []).length, 1, "the view switch is one pill track");
  // The picker is the screen's title, in a band of crest light.
  assert.match(markup, /class="m-mx-head"[^>]*>[\s\S]*?class="m-picker"/);
  assert.match(markup, /class="m-picker"[^>]*>[\s\S]*?VPG · Elite B/);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.match(markup, /<main class="m-screen[^"]*" id="main-content" tabindex="-1"/i);
  for (const label of ["Puan", "Fikstür", "Sonuçlar"]) assert.match(markup, new RegExp(`aria-pressed="(true|false)"[^>]*>${label}<`));
  assert.match(markup, /aria-pressed="true"[^>]*>Puan</);
  assert.match(markup, /<table/);
  assert.equal((markup.match(/aria-current="true"/g) || []).length, 1, "one ALTAIR row");
  assert.match(markup, /Tüm sütunlar/);
  assert.doesNotMatch(markup, /undefined|NaN/);
});

test("standings open on ALTAIR's place: rank, then points, played and goal difference, before the table", () => {
  const markup = renderMatches();
  assert.match(markup, /class="m-mx-spot"[\s\S]*?<span class="m-figure">7\.<\/span> <span class="m-mx-spot-label">sıra<\/span>[\s\S]*?ALTAIR eSports[\s\S]*?92 puan · 37 maç · averaj \+24[\s\S]*?<table/);
  const en = renderMatches({ locale:"en", copy:getMobileCopy("en") });
  assert.match(en, /<span class="m-figure">7th<\/span> <span class="m-mx-spot-label">place<\/span>/);
  assert.match(en, /92 pts · 37 played · GD \+24/);
  const without = renderMatches({ data:{ ...READY_STANDINGS, rows:MATCH_ROWS.map((row) => ({ ...row, isAltair:false })) } });
  assert.doesNotMatch(without, /m-mx-spot/, "no summary when ALTAIR is not in the table");
});

test("ALTAIR's place names the race around it: the leader, the place above and the place below", () => {
  const markup = renderMatches();
  assert.match(markup, /class="m-mx-gaps"[\s\S]*?<\/ul>[\s\S]*?<table/);
  assert.match(markup, /m-mx-gap--leader">Liderin <strong>6 puan<\/strong> gerisinde</);
  assert.match(markup, /m-mx-gap--above">6\. sıranın <strong>1 puan<\/strong> gerisinde</);
  assert.match(markup, /m-mx-gap--below">8\. sıranın <strong>1 puan<\/strong> önünde</);
  const en = renderMatches({ locale:"en", copy:getMobileCopy("en") });
  assert.match(en, /m-mx-gap--leader"><strong>6 pts<\/strong> behind the leader</);
  assert.match(en, /m-mx-gap--below"><strong>1 pt<\/strong> clear of 8th</);
  const level = renderMatches({ data:{ ...READY_STANDINGS, rows:MATCH_ROWS.map((row) => (row.position === 8 ? { ...row, points:92 } : row)) } });
  assert.match(level, /m-mx-gap--below">8\. sıra ile <strong>puanlar eşit<\/strong></);
});

test("every standings row carries its share of the leader's points for the bar under it", () => {
  const markup = renderMatches();
  assert.match(markup, /<tr style="--m-share:1">[\s\S]*?Team 1</);
  assert.match(markup, /<tr style="--m-share:0\.93877\d*" class="is-altair" aria-current="true"/);
});

test("fixtures mark the first match as next; results colour the row by outcome and light the winning score", () => {
  const match = { href:"/tr/maclar/m", external:false, startsAt:"2026-12-07T20:45:00.000Z", home:"ALTAIR eSports", away:"MBK FOLD", isAltairHome:true, isAltairAway:false };
  const fixtures = renderMatches({ view:"fixtures", data:{ ...READY_STANDINGS, rows:[], matches:[
    { ...match, id:1, score:null, outcome:null }, { ...match, id:2, score:null, outcome:null },
  ] } });
  assert.equal((fixtures.match(/m-mx-item--next/g) || []).length, 1);
  assert.match(fixtures, /m-mx-item--next[\s\S]*?<span class="m-mx-flag">Sıradaki<\/span>/);
  const results = renderMatches({ view:"results", data:{ ...READY_STANDINGS, rows:[], matches:[
    { ...match, id:3, score:{ home:3, away:0 }, outcome:"win" }, { ...match, id:4, score:{ home:1, away:1 }, outcome:"draw" },
  ] } });
  assert.match(results, /class="m-mx-item m-mx-item--win"/);
  assert.match(results, /class="m-mx-item m-mx-item--draw"/);
  assert.equal((results.match(/m-mx-side--lead/g) || []).length, 1, "only the winning side of a decided match");
  assert.doesNotMatch(results, /m-mx-flag/);
});

test("matches keep the view switch in a sticky bar and list fixtures under one heading per day", () => {
  const match = { href:"/tr/maclar/m", external:false, home:"ALTAIR eSports", away:"MBK FOLD", isAltairHome:true, isAltairAway:false, score:null, outcome:null };
  const markup = renderMatches({ view:"fixtures", now:Date.parse("2026-12-06T12:00:00.000Z"), data:{ ...READY_STANDINGS, rows:[], matches:[
    { ...match, id:1, startsAt:"2026-12-07T20:45:00.000Z" },
    { ...match, id:2, startsAt:"2026-12-07T21:15:00.000Z" }, // 00:15 on the 8th in Istanbul
    { ...match, id:3, startsAt:"2026-12-08T20:45:00.000Z" },
  ] } });
  assert.match(markup, /<div class="m-mx-bar"><div class="m-seg m-seg--pills"/);
  const heads = [...markup.matchAll(/<h2 class="m-mx-day-head">([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, "|"));
  assert.equal(heads.length, 2);
  assert.match(heads[0], /Yarın/);
  assert.match(heads[0], /7 Aralık Pazartesi/);
  assert.match(heads[1], /8 Aralık Salı/);
  assert.doesNotMatch(heads[1], /Yarın|Bugün/);
  assert.equal((markup.match(/class="m-mx-day"/g) || []).length, 2);
  assert.equal((markup.match(/m-mx-item--next/g) || []).length, 1);
  // Under a day heading a fixture shows its kick-off only.
  assert.match(markup, /<time[^>]*dateTime="2026-12-07T20:45:00.000Z"[^>]*>23:45<\/time>/i);
});

test("unavailable data shows the source link, not an empty table", () => {
  const markup = renderMatches({ data:{ ...READY_STANDINGS, status:"unavailable", rows:[], updatedAt:null } });
  assert.match(markup, /VPG resmî kaynağı/);
  assert.match(markup, /href="https:\/\/virtualprogaming\.com\/league\/Elite-B"/);
  assert.doesNotMatch(markup, /<table/);
  assert.doesNotMatch(markup, /Tüm sütunlar/);
});

test("matches lists fixtures as links and keeps the loading area tall", () => {
  const fixtures = renderMatches({
    view:"fixtures",
    data:{ ...READY_STANDINGS, rows:[], matches:[
      { id:1, href:"/tr/maclar/match-vpg-1", external:false, startsAt:"2026-12-07T20:45:00.000Z", home:"ALTAIR eSports", away:"MBK FOLD", score:null, isAltairHome:true, isAltairAway:false, outcome:null },
    ] },
  });
  assert.match(fixtures, /href="\/tr\/maclar\/match-vpg-1"/);
  assert.match(fixtures, /MBK FOLD/);
  assert.doesNotMatch(fixtures, /<table/);
  const loading = renderMatches({ data:{ ...READY_STANDINGS, status:"loading", rows:[], updatedAt:null } });
  assert.match(loading, /aria-busy="true"/);
  assert.doesNotMatch(loading, /undefined|NaN|Invalid Date/);
  const en = renderToStaticMarkup(React.createElement(MobileMatchesView, {
    locale:"en", copy:getMobileCopy("en"), competition:"eml-archive", view:"results", data:{ ...READY_STANDINGS, matches:[] },
    onCompetition:() => {}, onView:() => {},
  }));
  assert.match(en, /EML FC26 Summer League \(archive\)/);
  assert.match(en, /aria-pressed="true"[^>]*>Results</);
});

const SQUAD_PLAYERS = [
  { id:"1", name:"Kaleci Bir", position:"GK", apps:12, goals:0, assists:0 },
  { id:"2", name:"Stoper Gol", position:"CB", apps:10, goals:4, assists:0 },
  { id:"3", name:"Stoper Iki", position:"CB", apps:9, goals:1, assists:1 },
  { id:"4", name:"Forvet Asist", position:"ST", apps:8, goals:2, assists:6 },
  { id:"5", name:"Yeni Gelen", position:"ST", goals:0, assists:0 },
];

function renderSquad(props = {}) {
  return renderToStaticMarkup(React.createElement(MobileSquadView, {
    locale:"tr", copy:getMobileCopy("tr"), league:"vpg", onLeague:() => {},
    feed:{ data:{ players:SQUAD_PLAYERS }, loading:false, error:false, refetch:() => {} }, ...props,
  }));
}

test("squad lists players by position: each card has the position code, name, position and the same season line", () => {
  const markup = renderSquad();
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.equal((markup.match(/class="m-seg[ "]/g) || []).length, 1);
  assert.match(markup, /aria-pressed="true"[^>]*>VPG</);
  assert.match(markup, />Nex Leagues</);
  const labels = ["Kaleciler", "Defans", "Hücum"].map((label) => markup.indexOf(`>${label}<`));
  assert.ok(labels.every((index) => index > -1) && labels[0] < labels[1] && labels[1] < labels[2], "groups in field order");
  const rows = [...markup.matchAll(/<a\b[^>]*class="m-pf[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map((match) => match[0]);
  assert.equal(rows.length, 5);
  for (const row of rows) assert.match(row, /href="\/tr\/oyuncular\/vpg-/);
  const text = (name) => rows.find((row) => row.includes(name)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  // The code is the position at a glance, hidden from screen readers, which hear the position's name.
  assert.match(rows.find((row) => row.includes("Stoper Gol")), /<span class="m-pf-code" aria-hidden="true">CB<\/span>/);
  // Every player gets the same three figures, each with its label: no player is singled out by a different number.
  assert.match(text("Stoper Gol"), /Stoper Gol Stoper 10 maç 4 gol 0 asist$/);
  assert.match(text("Forvet Asist"), /Forvet Asist Forvet 8 maç 2 gol 6 asist$/);
  assert.match(rows.find((row) => row.includes("Kaleci Bir")), /<span class="m-pf-stats"><span class="m-pf-stat"><b class="m-figure">12<\/b> maç<\/span>/);
  // A player with no appearances on record has no season line rather than a row of blanks.
  assert.doesNotMatch(rows.find((row) => row.includes("Yeni Gelen")), /m-pf-stats/);
  assert.doesNotMatch(markup, /undefined|NaN/);
});

test("squad has a sticky position bar that jumps to each group, the first marked current", () => {
  const markup = renderSquad();
  const bar = markup.match(/<nav class="m-sq-jump"[^>]*>[\s\S]*?<\/nav>/);
  assert.ok(bar, "position bar");
  assert.match(bar[0], /aria-label="Pozisyonlar"/);
  const chips = [...bar[0].matchAll(/<button type="button"[^>]*>([^<]+)<\/button>/g)].map((match) => match[1]);
  assert.deepEqual(chips, ["Kaleciler", "Defans", "Hücum"]);
  assert.equal((bar[0].match(/aria-current="true"/g) || []).length, 1);
  assert.match(bar[0], /aria-current="true"[^>]*>Kaleciler</);
  assert.ok(markup.indexOf('class="m-sq-jump"') < markup.indexOf('class="m-sq-group"'), "the bar comes before the groups");
  assert.doesNotMatch(renderSquad({ feed:{ data:null, loading:true, error:false, refetch:() => {} } }), /m-sq-jump/, "no bar while loading");
});

test("pill switches carry one sliding lens after their buttons", () => {
  const squad = renderSquad();
  assert.match(squad, /<button[^>]*>Nex Leagues<\/button><span class="m-seg-lens" aria-hidden="true" style="--m-seg-index:0;--m-seg-count:2"><\/span><\/div>/);
  const matches = renderMatches({ view:"results" });
  assert.match(matches, /<button[^>]*>Sonuçlar<\/button><span class="m-seg-lens" aria-hidden="true" style="--m-seg-index:2;--m-seg-count:3"><\/span><\/div>/);
});

test("squad keeps its height while loading and offers retry on error", () => {
  const loading = renderSquad({ feed:{ data:null, loading:true, error:false, refetch:() => {} } });
  assert.ok((loading.match(/class="m-rail m-rail--skeleton" aria-hidden="true"/g) || []).length >= 2, "rails of empty figures");
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /Kadro yükleniyor/);
  const failed = renderSquad({ feed:{ data:null, loading:false, error:true, refetch:() => {} } });
  assert.match(failed, /Kadro şu anda yüklenemiyor/);
  assert.match(failed, /<button[^>]*class="m-btn m-btn--outline"[^>]*>Tekrar dene</);
});

test("squad opens external Nex profiles in a new tab", () => {
  const nex = renderSquad({ league:"nex", feed:{ data:{ players:[{ id:"n1", name:"Nex Oyuncu", position:"GK", apps:3, sourceUrl:"https://nexleagues.com/p/1" }] }, loading:false, error:false, refetch:() => {} } });
  assert.match(nex, /href="https:\/\/nexleagues\.com\/p\/1"/);
  assert.match(nex, /target="_blank"/);
  assert.match(nex, /yeni sekmede açılır/);
});

test("squad shows a player without a profile as plain text, not a dead link", () => {
  const players = [
    { id:"n1", name:"Linkli", position:"GK", apps:3, sourceUrl:"https://nexleagues.com/p/1" },
    { id:"n2", name:"Linksiz", position:"GK", apps:2 },
  ];
  const markup = renderSquad({ league:"nex", feed:{ data:{ players }, loading:false, error:false, refetch:() => {} } });
  assert.match(markup, /rel="noopener noreferrer"/);
  const plain = markup.match(/<div class="m-pf[^"]*">[\s\S]*?<\/div>/);
  assert.ok(plain, "static figure");
  assert.match(plain[0], /Linksiz/);
  assert.doesNotMatch(plain[0], /<a/);
  assert.equal((markup.match(/<a\b[^>]*class="m-pf[^"]*"/g) || []).length, 1);
  const vpg = renderSquad();
  assert.doesNotMatch(vpg, /target=/);
});

const ART_PLAYERS = [
  { id:"893787", name:"mcb06099", position:"GK", apps:29 },
  { id:"868786", name:"Xwrdodo", position:"ST", apps:30, goals:23 },
  { id:"860664", name:"creedxzenci", position:"CB", apps:30, goals:2 },
  { id:"869642", name:"LethalGullit", position:"CB", apps:12 },
  { id:"845171", name:"egehanski", position:"CB", apps:20 },
];
const artFeed = { data:{ players:ART_PLAYERS }, loading:false, error:false, refetch:() => {} };

test("squad opens on its own title band: no player singled out, the league and its size under the title", () => {
  const markup = renderSquad({ feed:artFeed });
  assert.doesNotMatch(markup, /m-sq-hero|m-hero-img|En çok maç|-720\.webp/);
  assert.doesNotMatch(markup, /m-screen--hero/);
  assert.match(markup, /<header class="m-sq-header"><h1 class="m-sq-title">Kadro<\/h1>/);
  assert.match(markup, /<p class="m-sq-sub">VPG · 5 oyuncu<\/p>/);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
});

test("a group of one or two shows large figures, three or more a rail", () => {
  const markup = renderSquad({ feed:artFeed });
  const section = (label) => {
    const start = markup.indexOf(`>${label}<span class="m-sq-count">`);
    return markup.slice(start, markup.indexOf("</section>", start));
  };
  assert.match(section("Defans"), /class="m-rail"/);
  assert.match(section("Defans"), /m-pf--small-rail/);
  assert.match(section("Defans"), /3 oyuncu/);
  assert.doesNotMatch(section("Kaleciler"), /class="m-rail"/);
  assert.match(section("Kaleciler"), /m-pf--large/);
});

test("Nex opens on the same title band and keeps one h1", () => {
  const nex = renderSquad({ league:"nex", feed:{ data:{ players:[{ id:"n1", name:"Nex Oyuncu", position:"GK", apps:3 }] }, loading:false, error:false, refetch:() => {} } });
  assert.doesNotMatch(nex, /m-hero-img|m-screen--hero/);
  assert.match(nex, /<p class="m-sq-sub">Nex Leagues · 1 oyuncu<\/p>/);
  assert.equal((nex.match(/<h1\b/g) || []).length, 1);
});

function renderPlay(locale = "tr", leaders = [], best = 0) {
  return renderToStaticMarkup(React.createElement(MobilePlayView, { locale, copy:getMobileCopy(locale), leaders, best }));
}

test("play hides the leaderboard without entries and links both games", () => {
  const empty = renderPlay("tr", []);
  assert.doesNotMatch(empty, /Bu hafta zirvede/);
  assert.match(empty, /href="\/tr\/penalti"/);
  assert.match(empty, /href="\/tr\/builder"/);
  assert.match(empty, /Tek hedef: zirve/);
  assert.equal((empty.match(/<h1[ >]/g) || []).length, 1);
  const image = empty.match(/<img[^>]*>/)[0];
  assert.match(image, /stadium-v1\.webp/);
  assert.match(image, /width="1536"/);
  assert.match(image, /height="1024"/);
  // The stadium is the hero under the clear bar, with the game's name in hero type and the one pill.
  assert.match(empty, /<main class="m-screen m-play m-screen--hero"/);
  assert.match(empty, /<h1 class="m-hero-title"[^>]*>Oyna<\/h1>/);
  assert.match(empty, /<h2 class="m-motto m-pl-title"[^>]*>Penalty Arena\.<\/h2>/);
  assert.match(empty, /<a class="m-btn m-pl-cta" href="\/tr\/penalti"><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg>Oyna<\/a>/);
});

test("play's entry puts the ball on the pitch and says how the game is played, from the game's own rules", () => {
  const markup = renderPlay("tr", []);
  assert.match(markup, /<img class="m-pl-ball" src="\/games\/penalty\/ball-v1\.webp" alt=""/);
  const facts = markup.match(/<dl class="m-pl-facts">[\s\S]*?<\/dl>/);
  assert.ok(facts, "the rules as figures");
  assert.match(facts[0], /<dt[^>]*>10<\/dt><dd>penaltı<\/dd>/);
  assert.match(facts[0], /<dt[^>]*>×2<\/dt><dd>Panenka puanı<\/dd>/);
  assert.match(facts[0], /<dt[^>]*>1800<\/dt><dd>tavan skor<\/dd>/);
  const en = renderPlay("en", []);
  assert.match(en, /<dt[^>]*>10<\/dt><dd>penalties<\/dd>/);
  assert.match(en, /<dt[^>]*>1800<\/dt><dd>top score<\/dd>/);
});

test("play shows this device's best beside the play button only once there is one", () => {
  assert.doesNotMatch(renderPlay("tr", [], 0), /m-pl-best/);
  assert.match(renderPlay("tr", [], 1240), /<p class="m-pl-best">Rekorun <strong class="m-figure">1240<\/strong><\/p>/);
  assert.match(renderPlay("en", [], 1240), /<p class="m-pl-best">Your best <strong class="m-figure">1240<\/strong><\/p>/);
});

test("play lists the weekly leaders with rank, name and score", () => {
  const markup = renderPlay("en", [{ playerId:"ORC-HI", score:1200 }, { playerId:"Nova", score:900 }]);
  assert.match(markup, /Top this week/);
  assert.match(markup, /ORC-HI/);
  assert.match(markup, /class="m-figure m-pl-score">1200</);
  assert.match(markup, /href="\/en\/penalty"/);
});

test("play builder is its own chapter: a title of the same rank as Penalty Arena, its archetypes, its steps and its button", () => {
  const markup = renderPlay("tr", []);
  const builder = markup.match(/<section class="m-pl-builder"[\s\S]*?<\/section>/);
  assert.ok(builder, "builder section");
  assert.match(builder[0], /<h2 class="m-motto m-pl-title" id="m-pl-builder">FC27 Builder\.<\/h2>/);
  assert.match(builder[0], /FC27 Pro Clubs oyuncunu kur, kaydet ve paylaş\./);
  assert.match(builder[0], /player-silhouette-192\.webp/);
  assert.equal((builder[0].match(/\/builder\/archetypes\/\d+\.png/g) || []).length, 13, "every archetype's emblem");
  const steps = builder[0].match(/<ol class="m-pl-steps">[\s\S]*?<\/ol>/);
  assert.ok(steps, "the way a build is made, in order");
  assert.match(steps[0], /<strong>Arketipini seç<\/strong><span>13 arketip<\/span>[\s\S]*?<strong>AP’ni dağıt<\/strong>[\s\S]*?<strong>Bağlantıyla paylaş<\/strong><span>Üyelik gerekmez<\/span>/);
  assert.match(builder[0], /<a class="m-btn m-btn--outline m-pl-create" href="\/tr\/builder">Oyuncunu oluştur<\/a>/);
  const en = renderPlay("en", []);
  assert.match(en, /<strong>Choose your archetype<\/strong><span>13 archetypes<\/span>/);
  assert.match(en, />Build your player<\/a>/);
});

function renderClub({ locale = "tr", view = null, honours = getVerifiedHonours() } = {}) {
  return renderToStaticMarkup(React.createElement(MobileClubView, { locale, copy:getMobileCopy(locale), view, honours }));
}

test("club root lists story, honours, kit, brands, follow, legal in order", () => {
  const markup = renderClub();
  const order = ["story", "honours", "kit", "brands", "follow", "legal"]
    .map((name) => markup.indexOf(`id="m-cl-${name}"`));
  order.forEach((index, i) => assert.ok(index >= 0, `heading ${i} present`));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "headings are in order");
  for (const needle of ["10×", "/tr/basarilar", "/tr/partnerlik", "/privacy.html", "https://discord.gg/UdpZVu8FK", "/terms.html"]) {
    assert.ok(markup.includes(needle), needle);
  }
  assert.match(markup, /href="#hikaye"/);
  assert.match(markup, /href="#forma"/);
  assert.match(markup, /<section[^>]*id="takip"/, "follow block is the #takip anchor");
  assert.equal((markup.match(/<h1[ >]/g) || []).length, 1);
  assert.match(markup, /src="\/jersey\/altair-jersey-front-480\.webp"/);
  assert.equal((markup.match(/aria-pressed=/g) || []).length, 0, "the language switch is the top bar's, not the club's");
  assert.equal((markup.match(/rel="noopener noreferrer"/g) || []).length, 6, "four channels and two legal links open outside");
});

test("club link arrows are decoration, not read aloud", () => {
  const markup = renderClub();
  for (const label of ["Hikâyemiz", "Tüm başarılar", "Formayı gör", "Markalar için"]) {
    assert.match(markup, new RegExp(`>${label}<span aria-hidden="true">.→</span></a>`), label);
  }
  // Every arrow on the club root sits inside an aria-hidden span.
  const arrows = (markup.match(/→/g) || []).length;
  const hidden = (markup.match(/<span aria-hidden="true">.→<\/span>/g) || []).length;
  assert.equal(hidden, arrows);
});

test("club honours rows say what the mark means", () => {
  const markup = renderClub();
  assert.match(markup, /Finalist/);
  assert.match(markup, /10 Şampiyonluk/);
  assert.match(renderClub({ locale:"en" }), /10 Championships/);
});

test("club shows a word, not a lone letter, for a final", () => {
  const markup = renderClub();
  const honours = markup.slice(markup.indexOf('class="m-cl-honours"'), markup.indexOf("</ul>", markup.indexOf('class="m-cl-honours"')));
  assert.match(honours, /class="m-figure m-cl-mark"[^>]*>Final</);
  assert.doesNotMatch(honours, />F</);
  assert.match(honours, /class="m-figure m-cl-mark"[^>]*>10×</);
});

test("club trophy cabinet shows one cup per title won, and an outline cup for a final", () => {
  const markup = renderClub();
  const rows = [...markup.matchAll(/<li class="m-cl-honour">[\s\S]*?<\/li>/g)].map((match) => match[0]);
  const row = (name) => rows.find((item) => item.includes(name));
  const cups = (item, kind) => (item.match(new RegExp(`class="m-cl-cup m-cl-cup--${kind}"`, "g")) || []).length;
  assert.equal(cups(row("BRFC"), "won"), 10);
  assert.equal(cups(row("EML"), "won"), 5);
  assert.equal(cups(row("ProLeague"), "won"), 0);
  assert.equal(cups(row("ProLeague"), "final"), 1);
  // The cups repeat what the result line says, so they are hidden from screen readers.
  for (const item of rows) assert.match(item, /<span class="m-cl-cups" aria-hidden="true">/);
});

test("club follow rows carry each platform's icon; the language lives in the top bar, not in a club section", () => {
  const markup = renderClub();
  const channels = [...markup.matchAll(/<a class="m-cl-channel"[\s\S]*?<\/a>/g)].map((match) => match[0]);
  assert.equal(channels.length, 4);
  for (const channel of channels) assert.match(channel, /<span class="m-cl-channel-icon" aria-hidden="true"><svg/);
  assert.doesNotMatch(markup, /m-cl-lang|m-cl-language|Site Dili/);
});

test("the top bar's language is one light switch showing TR and EN: the current side lit, each tap moves the light", () => {
  const copy = getMobileCopy("tr");
  for (const props of [{ title:null }, { title:"Kadro", backHref:"/tr/kadro" }, { title:null, overlay:true }]) {
    const markup = renderToStaticMarkup(React.createElement(MobileTopBar, { ...props, locale:"tr", copy, onLanguageChange:() => {} }));
    const buttons = markup.match(/<button type="button" class="m-lang[ "][\s\S]*?<\/button>/g) || [];
    assert.equal(buttons.length, 1, "one language button in the bar");
    assert.ok(markup.indexOf('class="m-lang ') > markup.indexOf('class="m-' + (props.backHref ? "back" : "mark") + '"'), "after the mark or back arrow");
    // Both languages are shown; the current one is lit, with the light behind it; a screen reader hears which is on and
    // what a tap does.
    assert.match(buttons[0], /^<button type="button" class="m-lang m-lang--tr">/);
    assert.match(buttons[0], /<span class="m-lang-light" aria-hidden="true"><\/span>/);
    assert.match(buttons[0], /<span class="m-lang-opt is-on" lang="tr">TR<\/span><span class="m-lang-opt" lang="en">EN<\/span>/);
    assert.match(buttons[0], /<span class="m-sr">Site Dili: <\/span>[\s\S]*<span class="m-sr">\. Türkçe seçili, İngilizceye geç<\/span><\/button>$/);
    assert.doesNotMatch(buttons[0], /aria-pressed|aria-label/, "its name is its text, which includes both visible codes");
  }
  const en = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, locale:"en", copy:getMobileCopy("en"), onLanguageChange:() => {} }));
  assert.match(en, /class="m-lang m-lang--en"/);
  assert.match(en, /<span class="m-lang-opt" lang="tr">TR<\/span><span class="m-lang-opt is-on" lang="en">EN<\/span>/);
  assert.match(en, /<span class="m-sr">\. English selected, switch to Turkish<\/span>/);
  assert.equal(otherLanguage("tr"), "en");
  assert.equal(otherLanguage("en"), "tr");
});

test("club kit figure offers 480 and 800 sources", () => {
  const markup = renderClub();
  const image = markup.match(/<img[^>]*altair-jersey-front[^>]*>/)[0];
  assert.match(image, /srcSet="\/jersey\/altair-jersey-front-480\.webp 480w, \/jersey\/altair-jersey-front-800\.webp 800w"|srcset="\/jersey\/altair-jersey-front-480\.webp 480w, \/jersey\/altair-jersey-front-800\.webp 800w"/);
  assert.match(image, /sizes="100vw"/);
  assert.match(image, /alt="[^"]+"/);
});

test("club opens on the crest in ray light under the clear bar", () => {
  const markup = renderClub();
  assert.match(markup, /<main class="m-screen m-club m-screen--hero"/);
  const hero = markup.match(/<section class="m-hero m-cl-hero"[\s\S]*?<\/section>/);
  assert.ok(hero, "club hero");
  assert.match(hero[0], /src="\/altair-crest-384\.webp"/);
  assert.match(hero[0], /<h2 class="m-motto m-cl-title" id="m-cl-story">/);
  assert.match(markup, /<h1 class="m-sr">Kulüp<\/h1>/);
});

test("club opens on the founding year, a new line and the club's promise", () => {
  const hero = renderClub().match(/<section class="m-hero m-cl-hero"[\s\S]*?<\/section>/)[0];
  assert.match(hero, /<p class="m-cl-founded">Kuruluş 2025<\/p>/);
  assert.match(hero, /id="m-cl-story">Tek arma\. Tek takım\.<\/h2>/);
  assert.match(hero, /kimse sahaya yalnız çıkmaz/);
  const en = renderClub({ locale:"en" }).match(/<section class="m-hero m-cl-hero"[\s\S]*?<\/section>/)[0];
  assert.match(en, /Founded 2025/);
  assert.match(en, /One badge\. One team\./);
});

test("club names the three values that hold the team together, between the story and the trophies", () => {
  const markup = renderClub();
  const values = markup.indexOf('id="m-cl-values"');
  assert.ok(values > markup.indexOf('id="m-cl-story"') && values < markup.indexOf('id="m-cl-honours"'));
  assert.match(markup, />Bizi bir arada tutan</);
  const list = markup.match(/<ul class="m-cl-values-list">[\s\S]*?<\/ul>/)[0];
  for (const name of ["Aidiyet", "Güven", "Ortak sorumluluk"]) assert.match(list, new RegExp(`class="m-cl-value-name">${name}<`));
  assert.doesNotMatch(list, />0\d</, "values are not a numbered sequence");
  assert.match(markup, /id="m-cl-honours">Kupa dolabı</);
});

test("club kit lists colours, design and detail; brands say what a partnership brings; follow rows show the handle", () => {
  const markup = renderClub();
  const details = markup.match(/<dl class="m-cl-details">[\s\S]*?<\/dl>/)[0];
  for (const pair of [["Renkler", "Beyaz ve ALTAIR mavisi"], ["Tasarım", "Dikey çizgiler"], ["Detay", "Altın dokunuşlar"]]) {
    assert.match(details, new RegExp(`<dt>${pair[0]}</dt><dd>${pair[1]}</dd>`));
  }
  assert.match(markup, /id="m-cl-brands">Birlikte değer üretelim</);
  assert.match(markup, /class="m-cl-text m-cl-brands-text">[^<]+</);
  assert.match(markup, /class="m-cl-channel-name">Instagram<\/span><span class="m-cl-channel-handle" translate="no">@altairesports<\/span>/);
  assert.match(markup, /id="m-cl-follow">Bizi takip et</);
});

test("club story and kit views are one legacy page with no root blocks", () => {
  for (const view of ["story", "kit"]) {
    const markup = renderClub({ view });
    assert.equal((markup.match(/<h1[ >]/g) || []).length, 1, view);
    assert.match(markup, /class="site m-legacy"/, view);
    assert.doesNotMatch(markup, /Site Dili|aria-pressed|m-cl-follow/, view);
  }
});

test("club root links the english views and anchor in english", () => {
  const markup = renderClub({ locale:"en" });
  assert.match(markup, /href="#story"/);
  assert.match(markup, /href="#kit"/);
  assert.match(markup, /<section[^>]*id="follow"/);
  assert.match(markup, /href="\/en\/honours"/);
  assert.match(markup, /href="\/en\/partnerships"/);
});

test("club root never shows unverified honours", () => {
  const markup = renderClub({ honours:[] });
  assert.doesNotMatch(markup, /m-cl-honours/);
  assert.doesNotMatch(markup, /10×/);
  assert.doesNotMatch(markup, /Tüm başarılar/);
  assert.doesNotMatch(markup, /\/tr\/basarilar/);
});

test("club shows only the first three honours", () => {
  const many = [1, 2, 3, 4].map((n) => ({ id:`h${n}`, mark:`${n}×`, locales:{ tr:{ competition:`Kupa ${n}` }, en:{ competition:`Cup ${n}` } } }));
  const markup = renderClub({ honours:many });
  assert.match(markup, /Kupa 3/);
  assert.doesNotMatch(markup, /Kupa 4/);
});

test("no tab root uses the old uppercase kicker", () => {
  const screens = {
    home:renderHome({ hero:{ kind:"no-match" }, lastResult:null, standing:null, status:"live" }),
    matches:renderMatches(),
    squad:renderSquad(),
    play:renderPlay("tr", [{ playerId:"Oyuncu", score:9 }]),
    club:renderClub(),
  };
  for (const [name, markup] of Object.entries(screens)) assert.doesNotMatch(markup, /m-kicker/, name);
});

function renderPortrait(player, league = "vpg") {
  return renderToStaticMarkup(React.createElement(PortraitFigure, {
    player, league, locale:"tr", copy:getMobileCopy("tr").squad, bests:null, size:"rail",
  }));
}

test("portrait figure falls back to the silhouette", () => {
  const markup = renderPortrait({ id:"999", name:"Ad Soyad", position:"ST", apps:3 });
  assert.match(markup, /player-silhouette-192\.webp/);
  assert.match(markup, />AD</);
  assert.doesNotMatch(markup, /\/players\/vpg\/999/);
});

test("portrait figure links a VPG player and shows the 360 image", () => {
  const markup = renderPortrait({ id:"868786", name:"Xwrdodo", position:"ST", goals:23, apps:30 });
  assert.match(markup, /href="\/tr\/[^"]*vpg-868786"/);
  assert.match(markup, /src="\/players\/vpg\/868786-360\.webp"/);
  assert.match(markup, /translate="no"/);
  assert.match(markup, /class="m-pf m-pf--rail"/);
});

test("top bar is clear when asked and keeps the crest", () => {
  const copy = getMobileCopy("tr");
  const markup = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, overlay:true, locale:"tr", copy }));
  assert.match(markup, /class="m-topbar m-topbar--overlay"/);
  assert.match(markup, /altair-crest-96.webp/);
  const solid = renderToStaticMarkup(React.createElement(MobileTopBar, { title:"Maçlar", locale:"tr", copy }));
  assert.match(solid, /class="m-topbar"/);
});

const HERO_ROSTER = [
  { id:"893787", name:"mcb06099", position:"GK", apps:29 },
  { id:"868786", name:"Xwrdodo", position:"ST", apps:30, goals:23 },
];
const homeBase = { hero:{ kind:"no-match" }, lastResult:null, standing:null, status:"live" };

test("home shows no player images", () => {
  // Even when a portrait and a roster are offered, Home is about the club and the match, not one player.
  const markup = renderHome({
    ...homeBase,
    heroImage:{ id:"868786", src:"/players/vpg/868786-720.webp", objectPosition:"50% 0%" },
    roster:{ players:HERO_ROSTER, loading:false, error:false },
  });
  assert.doesNotMatch(markup, /\/players\//);
  assert.doesNotMatch(markup, /class="m-rail|class="m-pf|m-hero-caption/);
});

test("home opens on the crest and the motto", () => {
  const markup = renderHome(homeBase);
  const hero = markup.match(/<section class="m-hero m-home-hero"[\s\S]*?<\/section>/);
  assert.ok(hero, "home hero");
  // The desktop hero's own logo, in the desktop's backlight, so the mark belongs to the scene instead of sitting on it.
  assert.match(hero[0], /<div class="m-home-art"><span class="m-backlight" aria-hidden="true">/);
  assert.match(hero[0], /<img[^>]*class="m-home-crest"[^>]*src="\/altair-brand-logo-480\.webp"/);
  assert.match(hero[0], /<img[^>]*class="m-home-crest"[^>]*srcSet="\/altair-brand-logo-240\.webp 240w, \/altair-brand-logo-480\.webp 480w"/i);
  assert.match(hero[0], /<img[^>]*class="m-home-crest"[^>]*alt=""/);
  assert.doesNotMatch(hero[0], /altair-crest-384/);
  assert.match(hero[0], /<h1 class="m-motto/);
});

test("home form reads in words", () => {
  const markup = renderHome({ ...homeBase, form:["L", "L", "D", "L", "W"] });
  const letters = [...markup.matchAll(/class="m-form-letter m-form-letter--[wdl][^"]*"[^>]*>([^<]+)</g)].map((match) => match[1]);
  assert.deepEqual(letters, ["M", "M", "B", "M", "G"]);
  assert.match(markup, /eskiden yeniye: Mağlubiyet, Mağlubiyet, Beraberlik, Mağlubiyet, Galibiyet/);
});

test("home drops the form row without results", () => {
  assert.doesNotMatch(renderHome({ ...homeBase, form:[] }), /m-form-letter/);
});

const faceOff = (markup) => markup.match(/<div class="m-vs">[\s\S]*?<\/div>/)?.[0] || "";

test("home's next match is a face-off: the club crest against the opponent's mark, kick-off between", () => {
  const markup = renderHome({ ...homeBase, hero:{ kind:"countdown", match:HOME_MATCH, startsAt:HOME_MATCH.startsAt, parts:{ days:1, hours:2, minutes:3, seconds:0 } } });
  const stage = faceOff(markup);
  assert.ok(stage, "face-off stage");
  const altair = stage.indexOf("m-vs-side--altair");
  const time = stage.indexOf("m-next-time");
  const away = stage.indexOf("TSV Buchbach");
  assert.ok(altair >= 0 && altair < time && time < away, "home side, kick-off, away side");
  assert.match(stage, /<img[^>]*src="\/altair-brand-logo-240\.webp"[^>]*alt=""/);
  assert.match(stage, /<span class="m-vs-mono" aria-hidden="true">TB<\/span>/);
  assert.match(stage, /<span class="m-sr">vs <\/span>/, "a screen reader hears home vs away");
});

test("an opponent with a logo shows its logo instead of a monogram", () => {
  const match = { ...HOME_MATCH, awayTeam:{ ...HOME_MATCH.awayTeam, logo:"/teams/tsv.png" } };
  const stage = faceOff(renderHome({ ...homeBase, hero:{ kind:"countdown", match, startsAt:match.startsAt, parts:{ days:1, hours:2, minutes:3, seconds:0 } } }));
  assert.match(stage, /<img[^>]*src="\/teams\/tsv\.png"[^>]*alt=""/);
  assert.doesNotMatch(stage, /m-vs-mono/);
});

test("the tab bar has one lens, placed on the current tab by its index, so it slides when the tab changes", () => {
  const markup = renderToStaticMarkup(React.createElement(MobileTabBar, { active:"play", locale:"tr", copy:getMobileCopy("tr") }));
  assert.equal((markup.match(/class="m-tab-lens"/g) || []).length, 1, "one lens");
  assert.ok(markup.includes('<span class="m-tab-lens" aria-hidden="true" style="--m-tab-index:3"></span>'), "play is the fourth tab");
  const none = renderToStaticMarkup(React.createElement(MobileTabBar, { active:null, locale:"tr", copy:getMobileCopy("tr") }));
  assert.ok(!none.includes("m-tab-lens"), "no lens outside the tabs");
});

test("home's standing reads as one score band: two matching columns and the form inside, the table link under it", () => {
  const markup = renderHome({
    ...homeBase,
    lastResult:{ opponent:"MBK FOLD", outcome:"W", score:{ own:3, other:0 } },
    standing:{ position:8, points:66, teams:26 },
    form:["L", "L", "D", "L", "W"],
  });
  const band = markup.match(/<div class="m-home-band">[\s\S]*?<\/p><\/div>/)?.[0] || "";
  assert.ok(band.includes('id="m-home-last"') && band.includes('id="m-home-league"') && band.includes("m-form-letters"), "both figures and the form sit in the band");
  // Each column is label, figure, one line: the competition moves out of the label into the link that opens it.
  assert.match(markup, /<h2 class="m-label m-home-stat-label" id="m-home-league">Lig sırası<\/h2>/);
  assert.match(markup, /<p class="m-home-sub"><span class="m-home-name">MBK FOLD<\/span> · <span class="m-home-outcome m-home-outcome--w">Galibiyet<\/span><\/p>/);
  const link = markup.indexOf("Elite B tablosu");
  assert.ok(link > markup.indexOf("m-form-letters"), "the table link follows the band");
  assert.ok(!band.includes("m-home-more"), "the link is outside the band");
  // The newest result is the brightest; older ones step down.
  assert.match(markup, /m-form-letter m-form-letter--w m-form-letter--newest/);
});
