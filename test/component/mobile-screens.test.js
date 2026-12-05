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
let getMobileCopy;
let MobileHomeView;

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
    ({ getMobileCopy } = await vite.ssrLoadModule("/src/mobile/mobileCopy.js"));
    ({ MobileHomeView } = await vite.ssrLoadModule("/src/mobile/home/MobileHome.jsx"));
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

test("top bar shows back on detail pages and the mark on home", () => {
  const copy = getMobileCopy("tr");
  const detail = renderToStaticMarkup(React.createElement(MobileTopBar, { title:"Maçlar", backHref:"/tr/maclar", locale:"tr", copy }));
  assert.match(detail, /class="m-back"/);
  assert.match(detail, /href="\/tr\/maclar"/);
  const home = renderToStaticMarkup(React.createElement(MobileTopBar, { title:null, locale:"tr", copy }));
  assert.doesNotMatch(home, /m-back/);
  assert.match(home, /aria-label="ALTAIR eSports"/);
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
  assert.equal(buttons.length, 1, "only one filled button");
  assert.match(buttons[0][0], /href="https:\/\/www\.twitch\.tv\/altairespor"/);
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
