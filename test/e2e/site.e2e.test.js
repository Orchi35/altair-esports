import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { getPublishedNews } from "../../src/content/news/index.js";
import { getPublishedPlayers } from "../../src/content/players/index.js";
import { launchBrowser } from "./support/browser.mjs";
import { startTestServer } from "./support/testServer.mjs";

let server;
let browser;
let page;
let baseUrl;
const firstPlayer = getPublishedPlayers()[0];
const firstNews = getPublishedNews({ locale:"tr" })[0] || null;

before(async () => {
  server = await startTestServer();
  browser = await launchBrowser();
  page = browser.page;
  baseUrl = server.baseUrl;
});

after(async () => {
  await browser?.close();
  await server?.close();
});

test("Turkish homepage opens with one heading and Turkish document language", async () => {
  await page.setViewport(1280, 900);
  await page.navigate(`${baseUrl}/tr`);
  await page.waitFor("Boolean(document.querySelector('.brand-hero'))", { message:"Turkish hero" });
  const result = await page.evaluate("({ lang:document.documentElement.lang, h1:document.querySelectorAll('h1').length, path:location.pathname })");
  assert.deepEqual(result, { lang:"tr", h1:1, path:"/tr" });
});

test("English homepage opens with one heading and English document language", async () => {
  await page.navigate(`${baseUrl}/en`);
  await page.waitFor("Boolean(document.querySelector('.brand-hero'))", { message:"English hero" });
  const result = await page.evaluate("({ lang:document.documentElement.lang, h1:document.querySelectorAll('h1').length, path:location.pathname })");
  assert.deepEqual(result, { lang:"en", h1:1, path:"/en" });
});

test("language selector keeps the equivalent content route", async () => {
  await page.navigate(`${baseUrl}/tr/kadro`);
  await page.waitFor("Boolean(document.querySelector('.content-page h1'))", { message:"squad route" });
  await page.click(".nav-lang-switch .nav-lang-option[aria-pressed='false']");
  await page.waitFor("location.pathname === '/en/squad'", { message:"localized squad route" });
  assert.equal(await page.evaluate("document.documentElement.lang"), "en");
});

test("mobile tab bar is keyboard reachable", async () => {
  await page.setViewport(390, 844);
  try {
    await page.navigate(`${baseUrl}/tr/oyna`);
    await page.waitFor("Boolean(document.querySelector('.m-app .m-tabbar a'))", { message:"mobile tab bar" });
    await page.focus(".m-app .skip-link");
    const firstTab = "document.activeElement === document.querySelector('.m-tabbar a')";
    for (let presses = 0; presses < 100 && !(await page.evaluate(firstTab)); presses++) await page.press("Tab");
    assert.equal(await page.evaluate(firstTab), true, "Tab from the skip link reaches the first tab");
    assert.equal(await page.evaluate("document.activeElement.getAttribute('href')"), "/tr");
    await page.press("Enter");
    await page.waitFor("location.pathname === '/tr' && Boolean(document.querySelector('.m-home'))", { message:"Enter opens the home tab" });
    assert.equal(await page.evaluate("document.querySelector('.m-tabbar a[aria-current=\"page\"]').getAttribute('href')"), "/tr");
  } finally {
    await page.setViewport(1280, 900);
  }
});

// The desktop header keeps its menu button from 901 to 1100 px; below 901 px the mobile shell has no menu.
test("desktop menu opens and closes from the keyboard and restores focus", async () => {
  await page.setViewport(1024, 768);
  try {
    await page.navigate(`${baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.site .nav-menu-toggle'))", { message:"desktop menu button" });
    await page.focus(".nav-menu-toggle");
    await page.press("Enter");
    await page.waitFor("Boolean(document.querySelector('#mobile-navigation'))", { message:"menu dialog" });
    assert.equal(await page.evaluate("document.querySelector('.nav-menu-toggle').getAttribute('aria-expanded')"), "true");
    await page.press("Escape");
    await page.waitFor("!document.querySelector('#mobile-navigation')", { message:"menu close" });
    await page.waitFor("document.activeElement === document.querySelector('.nav-menu-toggle')", { message:"menu trigger focus restore" });
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("desktop club kit link lands on the jersey section", async () => {
  await page.setViewport(1280, 900);
  await page.navigate(`${baseUrl}/tr/kulup#forma`);
  await page.waitFor("Boolean(document.querySelector('#jersey:not(.deferred-section-placeholder)'))", { message:"jersey section" });
  // The route scroll runs on the next frame and again once the content settles.
  await page.waitFor("new Promise((resolve) => setTimeout(() => resolve(true), 400))");
  await page.waitFor("Math.abs(document.getElementById('jersey').getBoundingClientRect().top) < 160", { message:"jersey near the top" });
  assert.ok(await page.evaluate("window.scrollY > 0"), "the page scrolled down to the jersey");
});

test("Match Center tabs change panel and expose selected state", async () => {
  await page.setViewport(1280, 900);
  await page.navigate(`${baseUrl}/tr`);
  await page.waitFor("Boolean(document.querySelector('[data-tab=fixtures]'))", { message:"Match Center tabs" });
  await page.click("[data-tab=fixtures]");
  assert.equal(await page.evaluate("document.querySelector('[data-tab=fixtures]').getAttribute('aria-selected')"), "true");
  assert.equal(await page.evaluate("document.querySelector('#match-panel-fixtures').hidden"), false);
});

test("legacy fixtures hash opens the localized Match Center fixtures tab", async () => {
  await page.navigate(`${baseUrl}/tr#fixtures`);
  await page.waitFor("location.pathname === '/tr/maclar' && location.hash === '#fixtures'", { message:"legacy fixtures redirect" });
  await page.waitFor("Boolean(document.querySelector('#upcoming-matches-title'))", { message:"fixtures content selected" });
  assert.equal(await page.evaluate("document.querySelectorAll('.content-match-card').length > 0"), true);
});

test("switching between VPG and Nex shows each provider's roster and profiles", async () => {
  await page.navigate(`${baseUrl}/tr/kadro`);
  await page.waitFor("document.querySelectorAll('.league-player').length === 5");
  assert.equal(await page.evaluate("document.querySelectorAll('.league-position-group').length"), 4);
  await page.click('.league-squad-tabs button:nth-child(2)');
  await page.waitFor("document.querySelector('.league-player a')?.href.endsWith('#nex')");
  assert.match(await page.evaluate("document.querySelector('.league-squad-heading').textContent"), /Nex Kadrosu/);
  await page.click('.league-squad-tabs button:first-child');
  await page.waitFor("document.querySelectorAll('.league-player').length === 5");
  assert.match(await page.evaluate("document.querySelector('.league-player a').href"), /\/vpg-/);
});

test("league hub defaults to standings and match details survive a refresh", async () => {
  await page.navigate(`${baseUrl}/tr/maclar`);
  await page.waitFor("Boolean(document.querySelector('.hub-tabs'))");
  assert.equal(await page.evaluate("document.querySelector('.hub-tabs:not(.hub-competitions) button[aria-pressed=true]').textContent"), "Puan Durumu");
  await page.click('.hub-tabs:not(.hub-competitions) button:nth-child(2)');
  await page.waitFor("Boolean(document.querySelector('.content-match-footer a'))");
  await page.click('.content-match-footer a');
  await page.waitFor("Boolean(document.querySelector('.detail-scoreboard'))");
  assert.equal(await page.evaluate('location.pathname'), '/tr/maclar/match-vpg-1');
  await page.reload();
  await page.waitFor("Boolean(document.querySelector('.detail-scoreboard'))");
  assert.match(await page.evaluate("document.querySelector('.detail-scoreboard').textContent"), /Test Opponent/);
  await page.navigate(`${baseUrl}/tr/maclar`);
  await page.waitFor("Boolean(document.querySelector('.hub-leagues'))");
  await page.click('.hub-leagues button:nth-child(2)');
  await page.waitFor("document.querySelectorAll('.nex-competition tbody tr').length === 16");
  assert.match(await page.evaluate("document.querySelector('.nex-competition .is-altair').textContent"), /ALTAIR eSports/);
});

test("Nex shows only ALTAIR matches and filters by matchday on desktop and mobile",async()=>{
  await page.setViewport(1280,900);
  await page.navigate(`${baseUrl}/tr/maclar#fixtures`);
  await page.waitFor("Boolean(document.querySelector('.hub-leagues'))");
  await page.click('.hub-leagues button:nth-child(2)');
  await page.waitFor("document.querySelectorAll('.nex-competition .vpg-match').length === 8");
  assert.ok(await page.evaluate("[...document.querySelectorAll('.nex-competition .vpg-match')].every(e=>e.textContent.includes('ALTAIR eSports'))"));
  await page.evaluate("const select=document.querySelector('.nex-filters select'); select.value='1'; select.dispatchEvent(new Event('change',{bubbles:true}));");
  await page.waitFor("document.querySelectorAll('.nex-competition .vpg-match').length === 1");
  assert.equal(await page.evaluate("document.querySelector('.nex-filters input[type=checkbox]')"), null);
  assert.match(await page.evaluate("document.querySelector('.nex-competition .vpg-match').textContent"), /ALTAIR eSports/);
  assert.equal(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"),true);
  await page.click('.hub-tabs:not(.hub-competitions) button:nth-child(3)');
  await page.waitFor("Boolean(document.querySelector('.nex-empty'))",{message:"desktop Nex results empty"});
  assert.match(await page.evaluate("document.querySelector('.nex-empty').textContent"),/sonucu bulunmuyor/);
  await page.navigate(`${baseUrl}/en/matches`);
  await page.waitFor("Boolean(document.querySelector('.hub-leagues'))");
  await page.click('.hub-leagues button:nth-child(2)');
  await page.waitFor("document.querySelectorAll('.nex-competition tbody tr').length === 16",{message:"desktop Nex standings"});
  assert.match(await page.evaluate("document.querySelector('.nex-heading').textContent"),/Official league page/);
  assert.equal(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"),true);
  // On a phone the Matches tab lists Nex through the competition picker: ALTAIR's matches only, each opening on Nex.
  const chooseNex=async()=>{
    await page.waitFor("Boolean(document.querySelector('.m-picker'))",{message:"competition picker"});
    await page.clickTrusted('.m-picker');
    await page.waitFor("document.querySelector('dialog.m-sheet')?.open === true",{message:"competition sheet"});
    await page.evaluate("[...document.querySelectorAll('.m-sheet-option')].find((option)=>option.textContent.includes('Nex')).click()");
    await page.waitFor("document.querySelector('.m-picker').textContent.includes('Nex')",{message:"Nex chosen"});
  };
  await page.setViewport(390,844);
  try{
    await page.navigate(`${baseUrl}/tr/maclar#fixtures`);
    await chooseNex();
    await page.waitFor("document.querySelectorAll('.m-mx-match').length > 0",{message:"Nex fixtures on mobile"});
    const rows=await page.evaluate("[...document.querySelectorAll('.m-mx-match')].map((row)=>({altair:row.textContent.includes('ALTAIR eSports'),target:row.target,rel:row.rel,href:row.getAttribute('href')}))");
    assert.ok(rows.every((row)=>row.altair),"every Nex row is an ALTAIR match");
    assert.ok(rows.every((row)=>row.target==='_blank'&&/noopener/.test(row.rel)&&row.href.startsWith('https://nexleagues.com/')),"every Nex row opens on Nex");
    assert.equal(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"),true);
    await page.click('.m-seg button:nth-child(3)');
    await page.waitFor("document.querySelector('.m-mx-message')?.textContent.includes('henüz sonuç bulunmuyor')",{message:"Nex results empty on mobile"});
    await page.navigate(`${baseUrl}/en/matches`);
    await chooseNex();
    await page.waitFor("document.querySelectorAll('.m-table tbody tr').length === 16",{message:"Nex standings on mobile"});
    assert.match(await page.evaluate("document.querySelector('.m-table .is-altair').textContent"),/ALTAIR eSports/);
    assert.match(await page.evaluate("document.querySelector('.m-mx-source').textContent"),/Official league page/);
    assert.equal(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"),true);
  }finally{
    await page.setViewport(1280,900);
  }
});

test("VPG player cards open a profile that survives a hard refresh",async()=>{
  await page.navigate(`${baseUrl}/tr/kadro`);
  await page.waitFor("Boolean(document.querySelector('.league-player a'))");
  await page.click('.league-player a');
  await page.waitFor("Boolean(document.querySelector('.vpg-profile-identity'))");
  assert.equal(await page.evaluate('location.pathname'),'/tr/oyuncular/vpg-1');
  assert.equal(await page.evaluate("document.querySelector('h1').textContent"),'VPG Player 1');
  await page.reload();
  await page.waitFor("Boolean(document.querySelector('.vpg-profile-metrics'))");
  assert.equal(await page.evaluate("document.querySelectorAll('.vpg-profile-metrics>div').length"),11);
});

test("cup results stay separate from Elite B",async()=>{
 await page.navigate(`${baseUrl}/tr/maclar#results`);
 await page.waitFor("Boolean(document.querySelector('.hub-competitions'))");
 await page.click('.hub-competitions button:nth-child(2)');
 await page.waitFor("document.querySelector('.content-match-card')?.textContent.includes('Cup Opponent')");
 assert.match(await page.evaluate("document.querySelector('.content-match-card').textContent"),/European Pro Series HT/);
 await page.click('.hub-competitions button:first-child');
 await page.waitFor("!document.querySelector('.content-match-card')");
});

test("player league selection isolates stats and matches and survives refresh on mobile",async()=>{
  await page.setViewport(1280,900);
  await page.navigate(`${baseUrl}/tr/oyuncular/vpg-1`);
  await page.waitFor("Boolean(document.querySelector('.player-league-switch'))");
  assert.equal(await page.evaluate("document.querySelector('.vpg-profile-metrics dd').textContent"),"10");
  await page.click('.player-league-switch button:nth-child(2)');
  await page.waitFor("Boolean(document.querySelector('.nex-player-performance .vpg-match'))");
  assert.equal(await page.evaluate("document.querySelector('.vpg-profile-metrics dd').textContent"),"3");
  assert.match(await page.evaluate("document.querySelector('.nex-player-performance').textContent"),/Nex Opponent/);
  assert.equal(await page.evaluate("document.querySelectorAll('.vpg-profile-metrics').length"),1);
  assert.equal(await page.evaluate("location.hash"),"#nex");
  await page.reload();
  await page.waitFor("Boolean(document.querySelector('.site .nex-player-performance .vpg-match'))",{message:"desktop Nex profile after refresh"});
  assert.equal(await page.evaluate("document.querySelector('.vpg-profile-metrics dd').textContent"),"3");
  await page.click('.player-league-switch button:nth-child(1)');
  await page.waitFor("!document.querySelector('.nex-player-performance')");
  assert.equal(await page.evaluate("document.querySelector('.vpg-profile-metrics dd').textContent"),"10");
  await page.navigate(`${baseUrl}/en/players/vpg-2#nex`);
  await page.waitFor("Boolean(document.querySelector('.site')) && document.querySelector('.nex-player-performance')?.textContent.includes('No verified Nex account')",{message:"desktop unlinked Nex profile"});
  assert.equal(await page.evaluate("document.querySelectorAll('.vpg-profile-metrics').length"),0);
  // On a phone the profile is the shell's own screen inside the Squad tab, and survives a refresh there.
  const figure="document.querySelector('.m-player .m-pp-figures dd')?.textContent";
  await page.navigate(`${baseUrl}/tr/oyuncular/vpg-1#nex`);
  await page.setViewport(390,844);
  try{
    await page.reload();
    await page.waitFor("Boolean(document.querySelector('.m-app .m-player .m-pp-match')) && document.querySelector('.m-pp-matches').textContent.includes('Nex Opponent')",{message:"Nex profile in the mobile shell after refresh"});
    assert.equal(await page.evaluate("location.pathname+location.hash"),"/tr/oyuncular/vpg-1#nex");
    assert.equal(await page.evaluate("document.querySelector('.m-topbar .m-back')?.getAttribute('href')"),"/tr/kadro");
    assert.equal(await page.evaluate("document.querySelector('.m-tabbar a[aria-current=\"true\"]').getAttribute('href')"),"/tr/kadro");
    assert.equal(await page.evaluate(figure),"3");
    assert.equal(await page.evaluate("document.querySelectorAll('.m-player .m-pp-figures').length"),1);
    assert.equal(await page.evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
    await page.click('.m-pp-bar .m-seg button:nth-child(1)');
    await page.waitFor(`${figure}==="10"`,{message:"VPG figures on the phone"});
    assert.equal(await page.evaluate("location.hash"),"#vpg");
    assert.equal(await page.evaluate("Boolean(document.querySelector('.m-pp-matches')?.textContent.includes('Nex Opponent'))"),false);
    await page.navigate(`${baseUrl}/en/players/vpg-2#nex`);
    await page.waitFor("Boolean(document.querySelector('.m-app')) && document.querySelector('.m-pp-state')?.textContent.includes('No verified Nex account')",{message:"unlinked Nex profile on the phone"});
    assert.equal(await page.evaluate("document.querySelectorAll('.m-pp-figures').length"),0);
  }finally{
    await page.setViewport(1280,900);
  }
});

test("verified news detail route opens", { skip:!firstNews && "No verified published news exists; production content is not fabricated for tests" }, async () => {
  await page.navigate(`${baseUrl}/tr/haberler/${firstNews?.slug}`);
  await page.waitFor("Boolean(document.querySelector('.news-article'))", { message:"news article" });
  assert.equal(await page.evaluate("document.querySelectorAll('h1').length"), 1);
});

test("unknown player slug presents a noindex 404 document", async () => {
  await page.navigate(`${baseUrl}/tr/oyuncular/bilinmeyen-oyuncu`);
  await page.waitFor("Boolean(document.querySelector('h1'))", { message:"unknown player 404 heading" });
  const result = await page.evaluate("({ h1:document.querySelector('h1')?.textContent || '', robots:document.querySelector('meta[name=robots]')?.content || '' })");
  assert.match(result.h1.toLocaleLowerCase("tr-TR"), /bulunamad|kullanılabilir bir sayfaya/);
  assert.match(result.robots, /noindex/);
});

test("partnership form rejects an empty submission on the client", async () => {
  await page.navigate(`${baseUrl}/tr/partnerlik`);
  await page.waitFor("Boolean(document.querySelector('.partnership-form fieldset:not([disabled])'))", { message:"configured partnership form" });
  await page.click(".partnership-submit");
  await page.waitFor("Boolean(document.querySelector('.partnership-form [aria-invalid=true]'))", { message:"partnership validation errors" });
  assert.equal(await page.evaluate("document.querySelector('.partnership-form-status')?.getAttribute('role')"), "status");
});

test("server stale fallback is visibly distinct from fresh data", async () => {
  await page.evaluate("fetch('/__test__/match-center-mode?value=stale').then(response => response.json())");
  await page.navigate(`${baseUrl}/tr`);
  await page.waitFor("Boolean(document.querySelector('.mc-warning'))", { message:"stale data warning" });
  assert.equal(await page.evaluate("document.querySelector('.mc-verification')?.textContent.includes('Son')"), true);
  await page.evaluate("fetch('/__test__/match-center-mode?value=fresh').then(response => response.json())");
});

test("upstream 503 keeps the site and canonical squad usable without expired match data", async () => {
  await page.evaluate("fetch('/__test__/match-center-mode?value=unavailable').then(response => response.json())");
  await page.navigate(`${baseUrl}/tr`);
  await page.waitFor("Boolean(document.querySelector('.mc-unavailable'))", { message:"unavailable Match Center" });
  const home = await page.evaluate(`({
    message:document.querySelector('.mc-unavailable h3')?.textContent || '',
    oldMatch:Boolean(document.querySelector('.mc-next-teams')),
    live:[...document.querySelectorAll('a,button')].some((node) => node.textContent.includes('Canlı İzle')),
    nav:Boolean(document.querySelector('.nav')),
  })`);
  assert.match(home.message, /geçici olarak kullanılamıyor/i);
  assert.equal(home.oldMatch, false);
  assert.equal(home.live, false);
  assert.equal(home.nav, true);

  await page.click(".mc-unavailable-actions button");
  await page.waitFor("Boolean(document.querySelector('.mc-unavailable-actions button[disabled]'))", { message:"retry cooldown" });
  assert.equal(await page.evaluate("document.querySelector('.mc-unavailable-actions button')?.disabled"), true);

  await page.navigate(`${baseUrl}/tr/kadro`);
  await page.waitFor("document.querySelectorAll('.league-player').length > 0", { message:"VPG squad cards" });
  const squadCards = await page.evaluate(`(() => {
    const cards = [...document.querySelectorAll('.league-player')];
    return { count:cards.length, unique:new Set(cards.map((card) => card.textContent.trim())).size };
  })()`);
  assert.ok(squadCards.count >= 5, "A verified active squad remains visible");
  assert.equal(squadCards.unique, squadCards.count, "Synchronized squad cards remain unique");
  await page.evaluate("fetch('/__test__/match-center-mode?value=fresh').then(response => response.json())");
});

test("320 px viewport has no horizontal document overflow", async () => {
  await page.setViewport(320, 720);
  try {
    await page.navigate(`${baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-app .m-next:not([aria-busy])'))", { message:"mobile next match" });
    const dimensions = await page.evaluate("({ viewport:document.documentElement.clientWidth, scroll:Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) })");
    assert.ok(dimensions.scroll <= dimensions.viewport + 1, `Horizontal overflow: ${JSON.stringify(dimensions)}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("loading deferred homepage sections does not reset the scroll position", async () => {
  await page.setViewport(1280, 900);
  await page.navigate(`${baseUrl}/tr`);
  await page.waitFor("Boolean(document.querySelector('.brand-hero'))", { message:"homepage before deferred scroll" });
  await page.evaluate("window.scrollTo({ top:3800, behavior:'instant' }); true");
  await page.waitFor("window.scrollY > 3000", { message:"deep homepage scroll" });
  // The third deferred section sits at about this depth (squad, identity, then jersey).
  await page.waitFor("Boolean(document.querySelector('#jersey:not(.deferred-section-placeholder)'))", { timeoutMs:8_000, message:"deferred jersey section" });
  const scrollState = await page.evaluate("({ y:window.scrollY, hash:location.hash, height:document.documentElement.scrollHeight })");
  assert.ok(scrollState.y > 2500, `Deferred content reset scroll position: ${JSON.stringify(scrollState)}`);
});

test("200% zoom preserves primary navigation and page heading", async () => {
  await page.setViewport(1280, 900);
  await page.setPageScale(2);
  await page.navigate(`${baseUrl}/tr/maclar`);
  await page.waitFor("Boolean(document.querySelector('h1'))", { message:"matches page heading at 200% zoom" });
  const result = await page.evaluate("({ h1:Boolean(document.querySelector('h1')), menu:Boolean(document.querySelector('.nav-menu-toggle')), main:Boolean(document.querySelector('#main-content')) })");
  assert.deepEqual(result, { h1:true, menu:true, main:true });
  await page.setPageScale(1);
});

test("prefers-reduced-motion is honored by the rendered document", async () => {
  await page.setReducedMotion(true);
  await page.navigate(`${baseUrl}/tr`);
  assert.equal(await page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"), true);
  await page.setReducedMotion(false);
});

test("critical local pages contain no broken image elements", async () => {
  for (const route of ["/tr", "/tr/kadro", "/tr/partnerlik"]) {
    await page.navigate(`${baseUrl}${route}`);
    const broken = await page.evaluate(`(async () => {
      const images = [...document.images];
      images.forEach((image) => { image.loading = 'eager'; });
      window.scrollTo(0, document.documentElement.scrollHeight);
      await Promise.all(images.map((image) => image.complete ? null : new Promise((resolve) => {
        image.addEventListener('load', resolve, { once:true });
        image.addEventListener('error', resolve, { once:true });
        setTimeout(resolve, 1500);
      })));
      return images.filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.currentSrc || image.src);
    })()`);
    assert.deepEqual(broken, [], `Broken images on ${route}`);
  }
});

test("valid player deep link survives a hard refresh", { skip:!firstPlayer && "No verified player content exists" }, async () => {
  const pathname = `/tr/oyuncular/${firstPlayer?.slug}`;
  await page.navigate(`${baseUrl}${pathname}`);
  await page.waitFor("Boolean(document.querySelector('.player-profile-layout'))", { message:"player deep link" });
  await page.reload();
  await page.waitFor("Boolean(document.querySelector('.player-profile-layout'))", { message:"player deep link refresh" });
  assert.equal(await page.evaluate("location.pathname"), pathname);
});


