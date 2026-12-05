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
