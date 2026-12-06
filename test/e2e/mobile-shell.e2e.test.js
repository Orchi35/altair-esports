import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { launchBrowser } from "./support/browser.mjs";
import { startTestServer } from "./support/testServer.mjs";

let server;
let browser;
let page;

// A local stand-in for the penalty API: an empty leaderboard, so nothing reaches the network.
async function penaltyHandler(request, response) {
  return response.json({ configured:true, entries:[] });
}

before(async () => {
  server = await startTestServer({ penaltyHandler });
  browser = await launchBrowser();
  page = browser.page;
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const rect = (selector) => `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { top:r.top, bottom:r.bottom, height:r.height }; })()`;
const tabBarShown = "(() => { const bar = document.querySelector('.m-tabbar'); return Boolean(bar) && getComputedStyle(bar).display !== 'none' && bar.getBoundingClientRect().height > 0; })()";

test("penalty is game mode on a phone: no tab bar, the game's own pitch, the shoot button on screen", async () => {
  await page.setViewport(390, 844);
  try {
    await page.navigate(`${server.baseUrl}/tr/penalti`);
    await page.waitFor("Boolean(document.querySelector('.pen-play-area'))", { message:"penalty pitch" });
    await page.waitFor("Boolean(document.querySelector('.m-topbar .m-back'))", { message:"back arrow" });
    assert.equal(await page.evaluate("document.querySelector('.m-back').getAttribute('href')"), "/tr/oyna");
    assert.equal(await page.evaluate(tabBarShown), false, "the tab bar is hidden on the penalty route");
    const field = await page.evaluate(rect(".pen-play-area"));
    const stadium = await page.evaluate(rect(".pen-stadium"));
    assert.ok(field.height >= 220, `play area height ${field.height}`);
    // The pitch keeps the size the game gives it at this width: nothing in the shell caps it.
    assert.ok(stadium.height >= 220, `pitch height ${stadium.height}`);
    // Taking the field scrolls the play area to the top; from there the shoot button is on screen.
    await page.evaluate("document.querySelector('.pen-play-area').scrollIntoView({ block:'start', behavior:'instant' })");
    const innerHeight = await page.evaluate("innerHeight");
    const primary = await page.evaluate(rect(".pen-primary"));
    const shoot = await page.evaluate(rect(".pen-controls .pen-primary"));
    assert.ok(primary.bottom <= innerHeight, `.pen-primary bottom ${primary.bottom} is past the screen ${innerHeight}`);
    assert.ok(shoot.bottom <= innerHeight, `shoot button bottom ${shoot.bottom} is past the screen ${innerHeight}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("builder keeps the tab bar on a phone", async () => {
  await page.setViewport(390, 844);
  try {
    await page.navigate(`${server.baseUrl}/tr/builder`);
    await page.waitFor("Boolean(document.querySelector('.builder-toolbar'))", { message:"builder" });
    assert.equal(await page.evaluate(tabBarShown), true, "the tab bar is shown on the builder route");
    assert.equal(await page.evaluate("document.querySelector('.m-tab[aria-current=true]').getAttribute('href')"), "/tr/oyna");
    assert.equal(await page.evaluate("document.querySelectorAll('.m-tab[aria-current]').length"), 1);
  } finally {
    await page.setViewport(1280, 900);
  }
});

const ROOTS = ["/tr", "/tr/maclar", "/tr/kadro", "/tr/oyna", "/tr/kulup"];
const activeTabHref = "document.querySelector('.m-tabbar a[aria-current=\"page\"]')?.getAttribute('href') ?? null";
// The tab a page inside a tab belongs to: aria-current "true", not "page".
const tabCurrent = "(() => { const tab = document.querySelector('.m-tabbar a[aria-current]'); return tab ? `${tab.getAttribute('href')} ${tab.getAttribute('aria-current')}` : null; })()";
const sheetOpen = "document.querySelector('dialog.m-sheet')?.open === true";

// Collects uncaught exceptions and console.error calls from the page while a test runs.
function watchConsoleErrors() {
  const errors = [];
  const onMessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails;
      errors.push(details.exception?.description || details.text);
    } else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      errors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" "));
    }
  };
  page.cdp.socket.addEventListener("message", onMessage);
  return { errors, stop:() => page.cdp.socket.removeEventListener("message", onMessage) };
}

async function freshLoad(url) {
  await page.cdp.send("Page.navigate", { url:"about:blank" });
  await page.waitFor("location.href === 'about:blank'", { message:"blank page" });
  await page.navigate(url);
}

// A screen is ready to measure once its data has settled: no busy region and no loading reused page; on the
// Play tab the leaderboard request has finished. These hold for fresh data and for the unavailable state.
const SCREEN_READY = "Boolean(document.querySelector('#main-content')) && !document.querySelector('#main-content[aria-busy=true], #main-content [aria-busy=true], .m-legacy-loading')"
  + " && (!document.querySelector('.m-play') || performance.getEntriesByType('resource').some((entry) => entry.name.includes('/api/penalty')))"
  + " && (!document.querySelector('.m-matches') || Boolean(document.querySelector('.m-mx-body > *')))";
const nextFrames = "new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))";

async function openMobile(url) {
  await page.navigate(url);
  await page.waitFor("Boolean(document.querySelector('.m-app .m-tabbar'))", { message:`mobile shell ${url}` });
}

test("tab bar marks the active tab on every root", async () => {
  await page.setViewport(390, 844);
  try {
    for (const path of ROOTS) {
      await openMobile(`${server.baseUrl}${path}`);
      assert.equal(await page.evaluate("document.querySelectorAll('.m-tabbar a[aria-current=\"page\"]').length"), 1, `one active tab on ${path}`);
      assert.equal(await page.evaluate(activeTabHref), path, `active tab on ${path}`);
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("competition picker switches to the cup and back with focus restored", async () => {
  await page.setViewport(390, 844);
  try {
    await openMobile(`${server.baseUrl}/tr/maclar`);
    await page.waitFor("Boolean(document.querySelector('.m-picker'))", { message:"competition picker" });
    const choose = async (label, current) => {
      await page.clickTrusted(".m-picker");
      await page.waitFor(sheetOpen, { message:"competition sheet open" });
      assert.equal(await page.evaluate(`document.querySelector('.m-sheet-option[aria-checked=true]').textContent.includes(${JSON.stringify(current)})`), true, `${current} is checked while the sheet is open`);
      await page.evaluate(`[...document.querySelectorAll('.m-sheet-option')].find((option) => option.textContent.includes(${JSON.stringify(label)})).click()`);
      await page.waitFor(`!(${sheetOpen})`, { message:"competition sheet closed" });
      assert.match(await page.evaluate("document.querySelector('.m-picker').textContent"), new RegExp(label));
      assert.equal(await page.evaluate("document.activeElement === document.querySelector('.m-picker')"), true, "focus returns to the picker");
    };
    await choose("European Pro Series HT", "Elite B");
    assert.equal(await page.evaluate("document.querySelector('.m-sheet-option[aria-checked=true]').textContent.includes('European Pro Series HT')"), true);
    await choose("Elite B", "European Pro Series HT");
    assert.equal(await page.evaluate("document.querySelector('.m-picker').textContent.includes('European Pro Series HT')"), false);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a close event queued by choosing a row does not shut the sheet when the picker reopens it at once", async () => {
  await page.setViewport(390, 844);
  try {
    await openMobile(`${server.baseUrl}/tr/maclar`);
    await page.waitFor("Boolean(document.querySelector('.m-picker'))", { message:"competition picker" });
    await page.clickTrusted(".m-picker");
    await page.waitFor(sheetOpen, { message:"competition sheet open" });
    // Pick a row (dialog.close() queues a close event), let React render, then reopen before that event is delivered (microtasks only).
    await page.evaluate(`(async () => {
      [...document.querySelectorAll('.m-sheet-option')].find((option) => option.textContent.includes('European Pro Series HT')).click();
      await Promise.resolve();
      document.querySelector('.m-picker').click();
    })()`);
    await page.waitFor("new Promise((resolve) => setTimeout(() => resolve(true), 150))");
    assert.equal(await page.evaluate(sheetOpen), true, "sheet stays open after the late close event");
  } finally {
    await page.setViewport(1280, 900);
  }
});

// Old one-page home hashes on a phone: the club sections open their club view or anchor (mobileRoutes
// LEGACY_HOME_VIEW), the rest follow the startup redirect (routes LEGACY_HASH_TARGETS).
const LEGACY_HASHES = [
  { from:"/tr#jersey", to:"/tr/kulup#forma", tab:"/tr/kulup" },
  { from:"/tr#identity", to:"/tr/kulup#hikaye", tab:"/tr/kulup" },
  { from:"/tr#broadcast", to:"/tr/kulup#takip", tab:"/tr/kulup" },
  { from:"/tr#honours", to:"/tr/basarilar", tab:"/tr/kulup" },
  { from:"/tr#sponsors", to:"/tr/partnerlik", tab:"/tr/kulup" },
  { from:"/tr#squad", to:"/tr/kadro", tab:"/tr/kadro" },
  { from:"/tr#fixtures", to:"/tr/maclar#fixtures", tab:"/tr/maclar" },
  { from:"/tr#matches", to:"/tr/maclar#results", tab:"/tr/maclar" },
  { from:"/en#jersey", to:"/en/club#kit", tab:"/en/club" },
  { from:"/en#identity", to:"/en/club#story", tab:"/en/club" },
  { from:"/en#broadcast", to:"/en/club#follow", tab:"/en/club" },
];

test("legacy home hashes open their phone screen", async () => {
  await page.setViewport(390, 844);
  try {
    for (const { from, to, tab } of LEGACY_HASHES) {
      await freshLoad(`${server.baseUrl}${from}`);
      await page.waitFor(`location.pathname + location.hash === ${JSON.stringify(to)} && Boolean(document.querySelector('.m-app .m-tabbar'))`, { message:`legacy ${from} → ${to}` });
      // A club view or reused page marks its tab as current ("true"); a tab root marks it as the page.
      assert.equal(await page.evaluate("document.querySelector('.m-tabbar a[aria-current]')?.getAttribute('href') ?? null"), tab, `active tab after ${from}`);
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("resizing across 900 px keeps the route and hash", async () => {
  const watcher = watchConsoleErrors();
  await page.setViewport(1280, 900);
  try {
    await page.navigate(`${server.baseUrl}/tr/maclar#fixtures`);
    await page.waitFor("Boolean(document.querySelector('.site'))", { message:"desktop site" });
    // Positive control: the watcher sees an error logged by the page, so an empty list below means something.
    await page.evaluate("console.error('watcher-control'); true");
    await page.waitFor("new Promise((resolve) => setTimeout(() => resolve(true), 50))");
    assert.ok(watcher.errors.some((error) => error.includes("watcher-control")), `watcher missed the control error: ${JSON.stringify(watcher.errors)}`);
    watcher.errors.length = 0;
    const where = "location.pathname + location.hash";
    assert.equal(await page.evaluate(where), "/tr/maclar#fixtures");
    await page.setViewport(390, 844);
    await page.waitFor("Boolean(document.querySelector('.m-app .m-seg'))", { message:"mobile shell after resize" });
    assert.equal(await page.evaluate(where), "/tr/maclar#fixtures", "path and hash after shrinking");
    assert.equal(await page.evaluate("document.querySelector('.m-seg button[aria-pressed=true]').textContent"), "Fikstür");
    await page.setViewport(1280, 900);
    await page.waitFor("Boolean(document.querySelector('.site')) && !document.querySelector('.m-app')", { message:"desktop site after resize" });
    assert.equal(await page.evaluate(where), "/tr/maclar#fixtures", "path and hash after growing");
    assert.deepEqual(watcher.errors, []);
  } finally {
    watcher.stop();
    await page.setViewport(1280, 900);
  }
});

test("no tab overflows at any shell width from 320 to 900", async () => {
  try {
    for (const width of [320, 360, 390, 414, 768, 820, 900]) {
      await page.setViewport(width, 844);
      for (const path of [...ROOTS, "/tr/maclar#fixtures", "/tr/maclar#results"]) {
        await freshLoad(`${server.baseUrl}${path}`);
        await page.waitFor("Boolean(document.querySelector('.m-app .m-tabbar'))", { message:`mobile shell ${path}` });
        await page.waitFor(SCREEN_READY, { message:`${path} content ready at ${width}px` });
        await page.evaluate(nextFrames);
        const size = await page.evaluate("({ scroll:document.documentElement.scrollWidth, inner:innerWidth })");
        assert.ok(size.scroll <= size.inner, `${path} at ${width}px overflows: ${JSON.stringify(size)}`);
      }
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

// Detail and other non-root pages reuse the desktop page inside the shell: one heading, one main, no desktop
// header or footer, a back arrow to their tab root, and their tab marked as current (not as the page) in the bar.
const REUSED = [
  { path:"/tr/basarilar", back:"/tr/kulup", tab:"/tr/kulup true" },
  { path:"/tr/partnerlik", back:"/tr/kulup", tab:"/tr/kulup true" },
  { path:"/tr/oyuncular/vpg-732864", back:"/tr/kadro", tab:"/tr/kadro true" },
  { path:"/tr/maclar/match-vpg-1", back:"/tr/maclar", tab:"/tr/maclar true" },
  // A page that is not found belongs to no tab.
  { path:"/tr/yok-boyle-sayfa", back:null, tab:null },
];

test("reused pages keep one heading and one main inside the shell", async () => {
  await page.setViewport(390, 844);
  try {
    for (const { path, back, tab } of REUSED) {
      await openMobile(`${server.baseUrl}${path}`);
      await page.waitFor("Boolean(document.querySelector('#main-content h1')) && !document.querySelector('.m-legacy-loading')", { message:`page heading ${path}` });
      const state = await page.evaluate(`({
        h1:document.querySelectorAll('h1').length,
        main:document.querySelectorAll('#main-content').length,
        menu:Boolean(document.querySelector('.nav-menu-toggle')),
        footer:Boolean(document.querySelector('footer.site-footer')),
        back:document.querySelector('.m-topbar .m-back')?.getAttribute('href') ?? null,
        tab:${tabCurrent},
      })`);
      assert.deepEqual(state, { h1:1, main:1, menu:false, footer:false, back, tab }, path);
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a matches view hash opens at the top", async () => {
  // A short screen, so the fixtures page is taller than the viewport and could have been scrolled.
  await page.setViewport(390, 360);
  try {
    await openMobile(`${server.baseUrl}/tr/maclar#fixtures`);
    await page.waitFor("Boolean(document.querySelector('.m-mx-body')) && !document.querySelector('.m-mx-body[aria-busy=true]')", { message:"fixtures loaded" });
    assert.equal(await page.evaluate("document.querySelector('.m-seg button[aria-pressed=true]').textContent"), "Fikstür");
    await page.evaluate(nextFrames);
    const metrics = await page.evaluate("({ scrollY, scrollHeight:document.documentElement.scrollHeight, innerHeight })");
    assert.ok(metrics.scrollHeight > metrics.innerHeight, `the page must be able to scroll: ${JSON.stringify(metrics)}`);
    assert.equal(metrics.scrollY, 0);
  } finally {
    await page.setViewport(1280, 900);
  }
});

const pause = (ms) => `new Promise((resolve) => setTimeout(() => resolve(true), ${ms}))`;

test("a Nex profile opened from a scrolled squad list starts at the top", async () => {
  // A short screen, so even the profile's loading state is taller than the viewport and could stay scrolled.
  await page.setViewport(390, 360);
  try {
    // Open a profile once first, so its page chunk is loaded and the profile renders as soon as it is tapped.
    await freshLoad(`${server.baseUrl}/tr/oyuncular/vpg-1`);
    await page.waitFor("Boolean(document.querySelector('#main-content h1')) && !document.querySelector('.m-legacy-loading')", { message:"profile chunk" });
    await page.clickTrusted('.m-tabbar a[href="/tr/kadro"]');
    await page.waitFor("Boolean(document.querySelector('.m-squad'))", { message:"squad screen" });
    await page.waitFor(SCREEN_READY, { message:"squad ready" });
    await page.clickTrusted(".m-squad .m-seg button:nth-child(2)");
    const nexRows = "[...document.querySelectorAll('.m-squad a.m-pf')].filter((row) => row.getAttribute('href').endsWith('#nex'))";
    await page.waitFor(`${nexRows}.length > 3`, { message:"Nex rows" });
    // The last profile row; tapping it first brings it to the middle of a scrolled list.
    await page.evaluate(`${nexRows}.at(-1).setAttribute('data-e2e-target', ''), true`);
    await page.evaluate("scrollTo({ top:document.documentElement.scrollHeight, behavior:'instant' }), true");
    await page.waitFor("scrollY > 200", { message:"squad list scrolled down" });
    await page.clickTrusted("[data-e2e-target]");
    await page.waitFor("location.pathname.startsWith('/tr/oyuncular/') && location.hash === '#nex'", { message:"Nex profile route" });
    await page.waitFor("Boolean(document.querySelector('#main-content h1')) && !document.querySelector('.m-legacy-loading')", { message:"profile heading" });
    // Past the hash-anchor settle timer, which must not move the profile either.
    await page.waitFor(pause(300));
    assert.equal(await page.evaluate("scrollY"), 0);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("the squad tab keeps its scroll position across a trip to Matches", async () => {
  // A short screen, so the five-player VPG test roster is taller than the viewport.
  await page.setViewport(390, 360);
  try {
    await freshLoad(`${server.baseUrl}/tr/kadro`);
    await page.waitFor("Boolean(document.querySelector('.m-squad'))", { message:"squad screen" });
    await page.waitFor(SCREEN_READY, { message:"squad ready" });
    const room = await page.evaluate("document.documentElement.scrollHeight - innerHeight");
    assert.ok(room > 150, `the squad list must be able to scroll: ${room}`);
    const target = Math.floor(room * 0.8);
    await page.evaluate(`scrollTo({ top:${target}, behavior:'instant' }), true`);
    await page.evaluate(nextFrames);
    await page.waitFor(pause(100));
    const before = await page.evaluate("scrollY");
    assert.ok(before > 100, `squad scrolled: ${before}`);
    await page.clickTrusted('.m-tabbar a[href="/tr/maclar"]');
    await page.waitFor("Boolean(document.querySelector('.m-matches'))", { message:"matches screen" });
    await page.waitFor(SCREEN_READY, { message:"matches ready" });
    await page.clickTrusted('.m-tabbar a[href="/tr/kadro"]');
    await page.waitFor("Boolean(document.querySelector('.m-squad'))", { message:"squad screen again" });
    await page.waitFor(SCREEN_READY, { message:"squad ready again" });
    await page.evaluate(nextFrames);
    await page.waitFor(pause(300));
    const after = await page.evaluate("scrollY");
    assert.ok(Math.abs(after - before) <= 3, `squad scroll ${before} → ${after}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("Home's full table link opens the Elite B standings, whatever Matches showed last", async () => {
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr/maclar`);
    await page.waitFor("Boolean(document.querySelector('.m-picker'))", { message:"competition picker" });
    await page.clickTrusted(".m-picker");
    await page.waitFor(sheetOpen, { message:"competition sheet open" });
    await page.evaluate("[...document.querySelectorAll('.m-sheet-option')].find((option) => option.textContent.includes('Nex')).click(), true");
    await page.waitFor(`!(${sheetOpen}) && document.querySelector('.m-picker').textContent.includes('Nex')`, { message:"Nex picked" });
    await page.clickTrusted('.m-seg button:nth-child(3)');
    await page.clickTrusted('.m-tabbar a[href="/tr"]');
    await page.waitFor("Boolean(document.querySelector('.m-home .m-home-more'))", { message:"home league row" });
    // With nothing scheduled the status block moves above the match once data arrives, so tap after it settles.
    await page.waitFor(SCREEN_READY, { message:"home ready" });
    await page.clickTrusted(".m-home .m-home-more");
    await page.waitFor("location.pathname === '/tr/maclar' && Boolean(document.querySelector('.m-picker'))", { message:"matches from home" });
    assert.equal(await page.evaluate("location.hash"), "#standings");
    assert.match(await page.evaluate("document.querySelector('.m-picker').textContent"), /Elite B/);
    assert.equal(await page.evaluate("document.querySelector('.m-seg button[aria-pressed=true]').textContent"), "Puan");
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("printing does not swap the layout; it follows the width again afterwards", async () => {
  await page.setViewport(1280, 900);
  try {
    await page.navigate(`${server.baseUrl}/tr/kadro`);
    await page.waitFor("Boolean(document.querySelector('.site'))", { message:"desktop site" });
    await page.cdp.send("Emulation.setEmulatedMedia", { media:"print" });
    await page.waitFor("matchMedia('print').matches", { message:"print media" });
    await page.setViewport(390, 844);
    await page.waitFor("matchMedia('(max-width: 900px)').matches", { message:"narrow while printing" });
    await page.waitFor(pause(200));
    assert.equal(await page.evaluate("Boolean(document.querySelector('.site')) && !document.querySelector('.m-app')"), true, "desktop tree kept while printing");
    await page.cdp.send("Emulation.setEmulatedMedia", { media:"" });
    await page.waitFor("Boolean(document.querySelector('.m-app .m-tabbar'))", { message:"mobile shell after printing" });
  } finally {
    await page.cdp.send("Emulation.setEmulatedMedia", { media:"" });
    await page.setViewport(1280, 900);
  }
});

test("the back arrow steps back through history when it came from its tab, and links there from a deep link", async () => {
  await page.setViewport(390, 844);
  try {
    // Reached from the squad list: the arrow steps back, so the system back gesture never returns to the profile.
    await freshLoad(`${server.baseUrl}/tr/kadro`);
    await page.waitFor(SCREEN_READY, { message:"squad ready" });
    await page.clickTrusted(".m-squad a.m-pf[href^='/tr/oyuncular/']");
    await page.waitFor("location.pathname.startsWith('/tr/oyuncular/') && Boolean(document.querySelector('.m-topbar .m-back'))", { message:"profile" });
    const profile = await page.evaluate("location.pathname + location.hash");
    await page.clickTrusted(".m-topbar .m-back");
    await page.waitFor("location.pathname === '/tr/kadro' && Boolean(document.querySelector('.m-squad'))", { message:"back to squad" });
    // history.length is capped (50 in Chrome), so the Navigation API says whether the arrow stepped back.
    assert.equal(await page.evaluate("navigation.canGoForward"), true, "the arrow stepped back instead of adding an entry");
    await page.evaluate("history.forward(), true");
    await page.waitFor(`location.pathname + location.hash === ${JSON.stringify(profile)}`, { message:"forward returns to the profile" });

    // Opened directly: there is no squad entry behind it, so the arrow is a plain link to the squad.
    await freshLoad(`${server.baseUrl}/tr/oyuncular/vpg-1`);
    await page.waitFor("Boolean(document.querySelector('.m-topbar .m-back'))", { message:"deep-linked profile" });
    await page.clickTrusted(".m-topbar .m-back");
    await page.waitFor("location.pathname === '/tr/kadro' && Boolean(document.querySelector('.m-squad'))", { message:"squad from deep link" });
    assert.equal(await page.evaluate("navigation.canGoForward"), false, "the link added the squad entry");
    await page.evaluate("history.back(), true");
    await page.waitFor("location.pathname === '/tr/oyuncular/vpg-1'", { message:"back returns to the deep-linked profile" });
  } finally {
    await page.setViewport(1280, 900);
  }
});

const overlayBar = "document.querySelector('.m-topbar')?.classList.contains('m-topbar--overlay') === true";

test("top bar is clear over the home hero and solid after it", async () => {
  // A short screen, so Home scrolls its hero fully behind the bar even when the test roster has no portraits.
  await page.setViewport(390, 560);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-home'))", { message:"home screen" });
    await page.waitFor(overlayBar, { message:"clear bar over the hero" });
    await page.evaluate("scrollTo({ top:document.documentElement.scrollHeight, behavior:'instant' }), true");
    await page.waitFor(`!(${overlayBar})`, { message:"solid bar past the hero" });
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("home's bar turns solid before the motto slides under it", async () => {
  // The cover has no picture, so the clear bar is only for the crest: type never runs under the wordmark.
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor(SCREEN_READY, { message:"home ready" });
    await page.waitFor(overlayBar, { message:"clear bar over the crest" });
    const bar = await page.evaluate("document.querySelector('.m-topbar').getBoundingClientRect().height");
    await page.evaluate(`scrollTo({ top:document.querySelector('.m-home-motto').getBoundingClientRect().top + scrollY - ${bar} - 2, behavior:'instant' }), true`);
    await page.evaluate(nextFrames);
    await page.waitFor(pause(150));
    assert.equal(await page.evaluate(overlayBar), false, "the bar is solid when the motto reaches it");
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a player profile's bar turns solid before the name slides under it", async () => {
  // The bar carries the back arrow and a title, so the profile's large name must never run under a clear bar.
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr/oyuncular/vpg-1`);
    await page.waitFor("document.querySelector('.m-pp-name')?.textContent === 'VPG Player 1'", { message:"profile loaded" });
    await page.waitFor(overlayBar, { message:"clear bar over the portrait" });
    const bar = await page.evaluate("document.querySelector('.m-topbar').getBoundingClientRect().height");
    await page.evaluate(`scrollTo({ top:document.querySelector('.m-pp-hero .m-hero-copy').getBoundingClientRect().top + scrollY - ${bar} + 2, behavior:'instant' }), true`);
    await page.evaluate(nextFrames);
    await page.waitFor(pause(150));
    assert.equal(await page.evaluate(overlayBar), false, "the bar is solid when the name block reaches it");
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a player's name is sized to its own length: a long handle shrinks onto one line, a short one keeps the full size", async () => {
  const name = (expected) => `document.querySelector('.m-pp-name')?.textContent === ${JSON.stringify(expected)}`;
  const fit = "(() => { const h = document.querySelector('.m-pp-name'); const lines = Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)); return { fits:h.scrollWidth <= h.clientWidth + 1, lines, size:parseFloat(getComputedStyle(h).fontSize), page:document.documentElement.scrollWidth <= innerWidth }; })()";
  try {
    for (const width of [320, 360, 390]) {
      await page.setViewport(width, 760);
      await freshLoad(`${server.baseUrl}/tr/oyuncular/vpg-3`);
      await page.waitFor(name("Longhandleplayer99"), { message:"long-named profile" });
      await page.evaluate(nextFrames);
      const long = await page.evaluate(fit);
      assert.equal(long.fits, true, `the long name fits the line at ${width}`);
      assert.equal(long.lines, 1, `the long name stays one word on one line at ${width}`);
      assert.equal(long.page, true, `no sideways scroll at ${width}`);
    }
    await page.setViewport(390, 760);
    await freshLoad(`${server.baseUrl}/tr/oyuncular/vpg-1`);
    await page.waitFor(name("VPG Player 1"), { message:"short-named profile" });
    await page.evaluate(nextFrames);
    assert.ok((await page.evaluate(fit)).size >= 44, "a short name keeps the full display size");
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("the top bar's language light switch moves the same page to English on one tap and back to Turkish on the next", async () => {
  const code = "document.querySelector('.m-topbar .m-lang .m-lang-opt.is-on')?.textContent";
  try {
    for (const width of [320, 390]) {
      await page.setViewport(width, 700);
      await freshLoad(`${server.baseUrl}/tr/kadro`);
      await page.waitFor(`${code} === 'TR'`, { message:"Turkish shown in the bar" });
      const bar = await page.evaluate("(() => { const b = document.querySelector('.m-topbar').getBoundingClientRect(); const l = document.querySelector('.m-lang').getBoundingClientRect(); return { inside:l.right <= b.right && l.left >= b.left, target:l.width >= 44 && l.height >= 44, page:document.documentElement.scrollWidth <= innerWidth }; })()");
      assert.deepEqual(bar, { inside:true, target:true, page:true }, `the button sits inside the bar at full touch size at ${width}`);
      await page.clickTrusted(".m-topbar .m-lang");
      await page.waitFor("location.pathname === '/en/squad'", { message:"English squad" });
      await page.waitFor(`${code} === 'EN'`, { message:"English shown in the bar" });
      await page.clickTrusted(".m-topbar .m-lang");
      await page.waitFor("location.pathname === '/tr/kadro'", { message:"back to the Turkish squad" });
      await page.waitFor(`${code} === 'TR'`, { message:"Turkish shown again" });
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a restored scroll below the hero arrives with a solid bar", async () => {
  // A short screen, so Home scrolls its hero fully behind the bar even when the test roster has no portraits.
  await page.setViewport(390, 560);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-home'))", { message:"home screen" });
    await page.waitFor(SCREEN_READY, { message:"home ready" });
    await page.evaluate("scrollTo({ top:document.documentElement.scrollHeight, behavior:'instant' }), true");
    await page.evaluate(nextFrames);
    await page.waitFor(pause(150));
    const before = await page.evaluate("scrollY");
    await page.clickTrusted('.m-tabbar a[href="/tr/maclar"]');
    await page.waitFor("Boolean(document.querySelector('.m-matches'))", { message:"matches screen" });
    await page.clickTrusted('.m-tabbar a[href="/tr"]');
    await page.waitFor("Boolean(document.querySelector('.m-home'))", { message:"home again" });
    await page.waitFor(SCREEN_READY, { message:"home ready again" });
    await page.evaluate(nextFrames);
    await page.waitFor(pause(300));
    const after = await page.evaluate("scrollY");
    assert.ok(Math.abs(after - before) <= 3, `home scroll ${before} → ${after}`);
    assert.equal(await page.evaluate(overlayBar), false, "the bar is solid over content");
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("home shows the next match above the fold under its cover", async () => {
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-home #m-next-title'))", { message:"home next match" });
    const title = await page.evaluate(rect("#m-next-title"));
    const fold = await page.evaluate("innerHeight - document.querySelector('.m-tabbar').getBoundingClientRect().height");
    assert.ok(title.top < fold, `next match title at ${title.top}, fold at ${fold}`);
    const hero = await page.evaluate(rect(".m-home-hero"));
    assert.ok(hero.top <= 0, `the hero starts at the top edge, not ${hero.top}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("home never scrolls sideways at 320 with the longest names", async () => {
  await page.setViewport(320, 640);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-home #m-next-title'))", { message:"home next match" });
    await page.evaluate(`document.querySelectorAll('.m-pf-name, .m-next-team, .m-home-name, .m-hero-caption-name').forEach((node) => { node.textContent = "SV Fühlingen-Chorweiler eSports"; }), true`);
    await page.evaluate(nextFrames);
    const widths = await page.evaluate("({ scroll:document.documentElement.scrollWidth, inner:innerWidth })");
    assert.ok(widths.scroll <= widths.inner, `page is ${widths.scroll}px wide at ${widths.inner}px`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("squad has no sideways scroll at 320 with rails", async () => {
  await page.setViewport(320, 640);
  try {
    await freshLoad(`${server.baseUrl}/tr/kadro`);
    await page.waitFor("Boolean(document.querySelector('.m-squad .m-sq-body:not([aria-busy])'))", { message:"squad ready" });
    for (const league of [1, 2]) {
      await page.clickTrusted(`.m-squad .m-seg button:nth-child(${league})`);
      await page.waitFor("Boolean(document.querySelector('.m-squad .m-pf'))", { message:"squad figures" });
      const widths = await page.evaluate("({ scroll:document.documentElement.scrollWidth, inner:innerWidth })");
      assert.ok(widths.scroll <= widths.inner, `league ${league}: page is ${widths.scroll}px wide at ${widths.inner}px`);
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("play's pill sits in the bottom half of the screen, above the tab bar", async () => {
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr/oyna`);
    await page.waitFor("Boolean(document.querySelector('.m-play .m-pl-cta'))", { message:"play screen" });
    const cta = await page.evaluate(rect(".m-pl-cta"));
    const innerHeight = await page.evaluate("innerHeight");
    const tabbar = await page.evaluate("document.querySelector('.m-tabbar').getBoundingClientRect().height");
    assert.ok(cta.top > innerHeight / 2, `pill top ${cta.top} is above half the screen ${innerHeight / 2}`);
    assert.ok(cta.bottom < innerHeight - tabbar, `pill bottom ${cta.bottom} is under the tab bar at ${innerHeight - tabbar}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("on a tablet the home cover stays one centred column with no player image", async () => {
  await page.setViewport(820, 1180);
  try {
    await freshLoad(`${server.baseUrl}/tr`);
    await page.waitFor("Boolean(document.querySelector('.m-home-hero .m-hero-copy'))", { message:"home cover" });
    const layout = await page.evaluate(`(() => {
      const crest = document.querySelector('.m-home-hero .m-home-crest').getBoundingClientRect();
      const copy = document.querySelector('.m-home-hero .m-hero-copy').getBoundingClientRect();
      return {
        crestMid:crest.left + crest.width / 2,
        copyMid:copy.left + copy.width / 2,
        images:document.querySelectorAll('.m-home img[src*="/players/"], .m-home .m-hero-img').length,
        inner:document.documentElement.clientWidth,
      };
    })()`);
    assert.equal(layout.images, 0, "no player image on Home");
    assert.ok(Math.abs(layout.crestMid - layout.inner / 2) <= 2, `crest centre at ${layout.crestMid} of ${layout.inner}`);
    assert.ok(Math.abs(layout.copyMid - layout.inner / 2) <= 2, `copy centre at ${layout.copyMid} of ${layout.inner}`);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("Matches never shows a clear bar", async () => {
  await page.setViewport(390, 844);
  try {
    await freshLoad(`${server.baseUrl}/tr/maclar`);
    await page.waitFor("Boolean(document.querySelector('.m-matches'))", { message:"matches screen" });
    await page.waitFor(SCREEN_READY, { message:"matches ready" });
    await page.waitFor(pause(200));
    assert.equal(await page.evaluate(overlayBar), false);
  } finally {
    await page.setViewport(1280, 900);
  }
});
