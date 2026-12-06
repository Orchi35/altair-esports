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
let getMobileCopy;
let MobilePlayerView;

before(async () => {
  vite = await createServer({
    root:projectDirectory,
    configFile:false,
    cacheDir:path.join(os.tmpdir(), `altair-mobile-player-${process.pid}`),
    appType:"custom",
    plugins:[react()],
    optimizeDeps:{ noDiscovery:true },
    server:{ middlewareMode:true, hmr:false },
  });
  ({ getMobileCopy } = await vite.ssrLoadModule("/src/mobile/mobileCopy.js"));
  ({ MobilePlayerView } = await vite.ssrLoadModule("/src/mobile/player/MobilePlayer.jsx"));
});

after(async () => {
  await vite?.close();
});

const ALTAIR = { name:"ALTAIR eSports", slug:"ALTAIR-eSports" };
// Twelve matches, one a day from 1 to 12 November; the newest (id 112) is a 3–0 win with a goal.
const KNOWN = new Map(Array.from({ length:12 }, (_, index) => {
  const id = 101 + index;
  const day = String(index + 1).padStart(2, "0");
  return [id, { id, startsAt:`2026-11-${day}T19:00:00.000Z`, homeTeam:ALTAIR, awayTeam:{ name:`Rival ${id}`, slug:`rival-${id}` }, score:{ home:index === 11 ? 3 : 1, away:index === 10 ? 2 : 0 } }];
}));
const STATS = Array.from({ length:12 }, (_, index) => ({
  id:101 + index, position:"ST", match_rating:index === 9 ? 0 : 6 + index / 10, goals:index === 11 ? 1 : 0, assists:index === 11 ? 2 : 0,
}));
const VPG = {
  status:"fresh", season:20, partial:false,
  player:{
    id:836365, name:"Michy", position:"ST", apps:41, goals:2, assists:16, fullName:"Ömer Tunç", nationality:"GB-ENG", bio:null,
    joinedAt:"2025-04-15T21:02:59.420Z", accounts:{ playstation:"MMichy23", xbox:null, ea:"MMichy23" },
    totals:{ goals:2, assists:16, shots:42, passes_made:415, tackles_made:27, saves:0, clean_sheet:0, yellow_card:0, red_card:0 },
    averageRating:5.94, matches:STATS,
  },
};
const NEX = {
  status:"fresh", season:"FC 27 1. SEZON", updatedAt:"2026-12-06T14:26:34.782Z",
  player:{
    id:"p-gt4hyz5xjdre", name:"Michy", handle:"MMichy23", apps:6, goals:10, assists:11, passes:65, tackles:5, manOfMatch:3, averageRating:8.95,
    sourceUrl:"https://nexleagues.com/players/p-gt4hyz5xjdre", matchesAvailable:true,
    matches:[{ id:"n1", round:4, startsAt:"2026-11-30T19:00:00.000Z", homeTeam:ALTAIR, awayTeam:{ name:"Nex Rival", slug:"nr" }, score:{ home:2, away:1 }, sourceUrl:"https://nexleagues.com/leagues/x/matches/n1" }],
  },
};

function render({ locale = "tr", id = 836365, league = "vpg", vpg = { data:VPG, error:null }, nex = { data:null, failed:false } } = {}) {
  return renderToStaticMarkup(React.createElement(MobilePlayerView, {
    locale, copy:getMobileCopy(locale), id, league, onLeague:() => {}, known:KNOWN,
    vpg:{ retry:() => {}, ...vpg }, nex:{ retry:() => {}, ...nex },
  }));
}

test("the profile opens on the player's portrait full bleed, the name large over its foot, the role, real name and country", () => {
  const markup = render();
  assert.match(markup, /<main class="m-screen m-screen--hero m-player" id="main-content" tabindex="-1">/);
  assert.equal((markup.match(/<h1\b/g) || []).length, 1);
  assert.match(markup, /<h1 class="m-pp-name" id="m-pp-name" translate="no">Michy<\/h1>/);
  assert.match(markup, /<img class="m-hero-img m-pp-img" src="\/players\/vpg\/836365-720\.webp" srcset="\/players\/vpg\/836365-360\.webp 360w, \/players\/vpg\/836365-720\.webp 720w"/i);
  assert.match(markup, /class="m-pp-role"><abbr title="Forvet">ST<\/abbr> <span>Forvet<\/span>/);
  assert.match(markup, /<p class="m-pp-meta">Ömer Tunç · İngiltere<\/p>/);
  assert.doesNotMatch(markup, /undefined|NaN/);
});

test("a player without art gets Builder's silhouette with initials instead of a picture", () => {
  const markup = render({ id:1, vpg:{ data:{ ...VPG, player:{ ...VPG.player, id:1, name:"Kaleci Bir" } }, error:null } });
  assert.doesNotMatch(markup, /m-pp-img/);
  assert.match(markup, /class="m-pp-ghost"[\s\S]*?player-silhouette-192\.webp[\s\S]*?<span class="m-pp-initials">KA<\/span>/);
});

test("the league switch is a pill pair in the sticky band, VPG pressed", () => {
  const markup = render();
  assert.match(markup, /<div class="m-pp-bar"><div class="m-seg m-seg--pills" role="group" aria-label="Maç ve istatistik ligi">/);
  assert.match(markup, /aria-pressed="true"[^>]*>VPG</);
  assert.match(markup, /aria-pressed="false"[^>]*>Nex League</);
});

test("the season opens on the average rating as a ring out of ten, beside appearances, goals and assists", () => {
  const markup = render();
  assert.match(markup, /class="m-pp-ring"[^>]*style="--m-ring:59\.4"/);
  assert.match(markup, /<strong class="m-pp-ring-value m-figure">5,94<\/strong>/);
  assert.match(markup, /<dl class="m-pp-figures">[\s\S]*?<dt>maç<\/dt><dd class="m-figure">41<\/dd>[\s\S]*?<dt>gol<\/dt><dd class="m-figure">2<\/dd>[\s\S]*?<dt>asist<\/dt><dd class="m-figure">16<\/dd>/);
  assert.match(markup, /Sezon 20 · ALTAIR formasıyla tüm VPG organizasyonları/);
  assert.match(render({ locale:"en" }), /<strong class="m-pp-ring-value m-figure">5\.94<\/strong>/);
});

test("the form shows the last ten ratings as bars, newest at the right, coloured by the result; a match without a rating is a stub", () => {
  const markup = render();
  const form = markup.match(/<ol class="m-pp-form-bars">[\s\S]*?<\/ol>/)[0];
  assert.equal((form.match(/<li class="m-pp-form-bar/g) || []).length, 10);
  assert.equal((form.match(/m-pp-form-bar--none/g) || []).length, 1);
  assert.match(form, /m-pp-form-bar--loss/);
  assert.match(form, /<li class="m-pp-form-bar m-pp-form-bar--win" style="--m-rating:0\.71">[\s\S]*?7,1<\/span><\/li>\s*<\/ol>|<li class="m-pp-form-bar m-pp-form-bar--win" style="--m-rating:0\.71">[\s\S]*?7,1<\/span><\/li><\/ol>/);
});

test("the season detail lists every other total with its per-match figure", () => {
  const markup = render();
  assert.match(markup, /<dt>Pas<\/dt><dd><strong>415<\/strong><span>maç başına 10,1<\/span><\/dd>/);
  assert.match(markup, /<dt>Şut<\/dt><dd><strong>42<\/strong><span>maç başına 1<\/span><\/dd>/);
  assert.match(markup, /<dt>Kırmızı kart<\/dt><dd class="is-zero"><strong>0<\/strong>/);
});

test("matches list ten rows, newest first, each with the opponent, ALTAIR's score, what the player did and the rating; the rest opens on request", () => {
  const markup = render();
  const list = markup.match(/<ol class="m-pp-matches">[\s\S]*?<\/ol>/)[0];
  assert.equal((list.match(/<li class="m-pp-match/g) || []).length, 10);
  assert.match(list, /^<ol class="m-pp-matches"><li class="m-pp-match m-pp-match--win"><a class="m-pp-match-link" href="\/tr\/maclar\/match-vpg-112">[\s\S]*?Rival 112[\s\S]*?3–0[\s\S]*?1 gol · 2 asist[\s\S]*?7,1/);
  // A whole-number rating keeps its decimal, so the column of ratings reads alike: 6 is "6,0".
  assert.match(list, /Rival 111[\s\S]*?<\/span>7,0<\/span>/);
  assert.match(markup, /<button type="button" class="m-btn m-btn--outline m-pp-more" aria-expanded="false">Tüm sezonu göster \(12 maç\)<\/button>/);
});

test("about the player: country, joining date and the accounts, each once", () => {
  const markup = render();
  const about = markup.match(/<dl class="m-pp-facts">[\s\S]*?<\/dl>/)[0];
  assert.match(about, /<dt>Ülke \/ bölge<\/dt><dd>İngiltere<\/dd>/);
  assert.match(about, /<dt>VPG’ye katılım<\/dt><dd>16 Nis 2025<\/dd>/);
  assert.match(about, /<dt>PlayStation, EA hesabı<\/dt><dd translate="no">MMichy23<\/dd>/);
});

test("while the profile loads the heading says so; an unknown player says it is not in the squad", () => {
  const loading = render({ vpg:{ data:null, error:null } });
  assert.match(loading, /<h1 class="m-pp-name" id="m-pp-name">Oyuncu profili<\/h1>/);
  assert.match(loading, /role="status"[^>]*>Profil yükleniyor…</);
  const missing = render({ vpg:{ data:null, error:"not-found" } });
  assert.match(missing, /Oyuncu güncel VPG kadrosunda bulunamadı\./);
  assert.match(render({ vpg:{ data:null, error:"unavailable" } }), /<button type="button" class="m-btn m-btn--outline"[^>]*>Tekrar dene<\/button>/);
});

test("the Nex League view shows the Nex season the same way, with the account and its matches", () => {
  const markup = render({ league:"nex", nex:{ data:NEX, failed:false } });
  assert.match(markup, /aria-pressed="true"[^>]*>Nex League</);
  assert.match(markup, /<strong class="m-pp-ring-value m-figure">8,95<\/strong>/);
  assert.match(markup, /<dt>maç<\/dt><dd class="m-figure">6<\/dd>[\s\S]*?<dt>gol<\/dt><dd class="m-figure">10<\/dd>/);
  assert.match(markup, /<dt>Maçın oyuncusu<\/dt><dd><strong>3<\/strong>/);
  assert.match(markup, /Nex hesabı <strong translate="no">Michy<\/strong> \(<span translate="no">MMichy23<\/span>\)/);
  assert.match(markup, /href="https:\/\/nexleagues\.com\/players\/p-gt4hyz5xjdre" target="_blank" rel="noopener noreferrer">Nex profili/);
  assert.match(markup, /class="m-pp-match m-pp-match--win"[\s\S]*?Nex Rival[\s\S]*?2–1/);
  assert.doesNotMatch(markup, /m-pp-form-bars/, "Nex has no per-match ratings");
  const unlinked = render({ league:"nex", nex:{ data:{ status:"unlinked", player:null }, failed:false } });
  assert.match(unlinked, /Bu oyuncu için doğrulanmış bir Nex hesabı eşleşmesi bulunmuyor\./);
});
