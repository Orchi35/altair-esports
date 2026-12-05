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
    assert.equal(await page.evaluate("document.querySelector('.m-tab[aria-current=page]').getAttribute('href')"), "/tr/oyna");
  } finally {
    await page.setViewport(1280, 900);
  }
});

const ROOTS = ["/tr", "/tr/maclar", "/tr/kadro", "/tr/oyna", "/tr/kulup"];
const activeTabHref = "document.querySelector('.m-tabbar a[aria-current=\"page\"]')?.getAttribute('href') ?? null";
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
    const choose = async (label) => {
      await page.clickTrusted(".m-picker");
      await page.waitFor(sheetOpen, { message:"competition sheet open" });
      await page.evaluate(`[...document.querySelectorAll('.m-sheet-option')].find((option) => option.textContent.includes(${JSON.stringify(label)})).click()`);
      await page.waitFor(`!(${sheetOpen})`, { message:"competition sheet closed" });
      assert.match(await page.evaluate("document.querySelector('.m-picker').textContent"), new RegExp(label));
      assert.equal(await page.evaluate("document.activeElement === document.querySelector('.m-picker')"), true, "focus returns to the picker");
    };
    await choose("European Pro Series HT");
    assert.equal(await page.evaluate("document.querySelector('.m-sheet-option[aria-checked=true]').textContent.includes('European Pro Series HT')"), true);
    await choose("Elite B");
    assert.equal(await page.evaluate("document.querySelector('.m-picker').textContent.includes('European Pro Series HT')"), false);
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("legacy home hash opens the club kit view on a phone", async () => {
  await page.setViewport(390, 844);
  try {
    await page.navigate(`${server.baseUrl}/tr#jersey`);
    await page.waitFor("location.pathname + location.hash === '/tr/kulup#forma'", { message:"legacy #jersey redirect" });
    assert.equal(await page.evaluate("location.pathname + location.hash"), "/tr/kulup#forma");
    assert.equal(await page.evaluate(activeTabHref), "/tr/kulup");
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
    await page.setViewport(390, 844);
    await page.waitFor("Boolean(document.querySelector('.m-app .m-seg'))", { message:"mobile shell after resize" });
    assert.equal(await page.evaluate("location.hash"), "#fixtures");
    assert.equal(await page.evaluate("document.querySelector('.m-seg button[aria-pressed=true]').textContent"), "Fikstür");
    await page.setViewport(1280, 900);
    await page.waitFor("Boolean(document.querySelector('.site')) && !document.querySelector('.m-app')", { message:"desktop site after resize" });
    assert.equal(await page.evaluate("location.pathname"), "/tr/maclar");
    assert.deepEqual(watcher.errors, []);
  } finally {
    watcher.stop();
    await page.setViewport(1280, 900);
  }
});

test("no tab overflows at phone widths", async () => {
  try {
    for (const width of [320, 360, 414, 820]) {
      await page.setViewport(width, 844);
      for (const path of ROOTS) {
        await openMobile(`${server.baseUrl}${path}`);
        const size = await page.evaluate("({ scroll:document.documentElement.scrollWidth, inner:innerWidth })");
        assert.ok(size.scroll <= size.inner, `${path} at ${width}px overflows: ${JSON.stringify(size)}`);
      }
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

// Detail and other non-root pages reuse the desktop page inside the shell: one heading, one main, no desktop
// header or footer, a back arrow to their tab root, and their tab marked in the bar.
const REUSED = [
  { path:"/tr/basarilar", back:"/tr/kulup", tab:"/tr/kulup" },
  { path:"/tr/partnerlik", back:"/tr/kulup", tab:"/tr/kulup" },
  { path:"/tr/oyuncular/vpg-732864", back:"/tr/kadro", tab:"/tr/kadro" },
  { path:"/tr/maclar/match-vpg-1", back:"/tr/maclar", tab:"/tr/maclar" },
  { path:"/tr/yok-boyle-sayfa", back:null, tab:"/tr" },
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
        tab:${activeTabHref},
      })`);
      assert.deepEqual(state, { h1:1, main:1, menu:false, footer:false, back, tab }, path);
    }
  } finally {
    await page.setViewport(1280, 900);
  }
});

test("a matches view hash opens at the top", async () => {
  await page.setViewport(390, 844);
  try {
    await openMobile(`${server.baseUrl}/tr/maclar#fixtures`);
    await page.waitFor("Boolean(document.querySelector('.m-mx-body')) && !document.querySelector('.m-mx-body[aria-busy=true]')", { message:"fixtures loaded" });
    assert.equal(await page.evaluate("document.querySelector('.m-seg button[aria-pressed=true]').textContent"), "Fikstür");
    assert.equal(await page.evaluate("window.scrollY"), 0);
  } finally {
    await page.setViewport(1280, 900);
  }
});
