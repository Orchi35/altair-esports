import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { launchBrowser } from "./support/browser.mjs";
import { startTestServer } from "./support/testServer.mjs";

let server;
let browser;
let page;

// A local stand-in for the penalty API: an empty leaderboard and a round that never reaches the network.
async function penaltyHandler(request, response) {
  if (request.method === "GET") return response.json({ configured:true, entries:[] });
  return response.json({
    token:"mobile-shell",
    timingMode:"instant",
    shots:Array.from({ length:10 }, () => ({ keeperX:.2, keeperY:.5, saveRoll:.99 })),
  });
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

const rect = (selector) => `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { top:r.top, bottom:r.bottom }; })()`;

test("penalty pitch and shoot button sit above the tab bar on a phone", async () => {
  await page.setViewport(390, 844);
  try {
    await page.navigate(`${server.baseUrl}/tr/penalti`);
    await page.waitFor("Boolean(document.querySelector('.pen-play-area'))", { message:"penalty pitch" });
    await page.waitFor("Boolean(document.querySelector('.m-tabbar'))", { message:"mobile tab bar" });
    // Taking the field scrolls the play area to the top of the screen; that is the view the player shoots from.
    await page.evaluate("localStorage.setItem('altair.penalty.playerId', 'Shell-QA')");
    await page.navigate(`${server.baseUrl}/tr/penalti`);
    await page.waitFor("Boolean(document.querySelector('.pen-start-actions button'))", { message:"start button" });
    await page.click(".pen-start-actions button");
    await page.waitFor("document.querySelector('.pen-controls .pen-primary')?.disabled === false", { message:"shoot button ready" });
    await page.evaluate("new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    // Once the round starts the intro overlay is gone, so the first .pen-primary is the shoot button.
    const field = await page.evaluate(rect(".pen-play-area"));
    const shoot = await page.evaluate(rect(".pen-primary"));
    const topbar = await page.evaluate(rect(".m-topbar"));
    const tabbar = await page.evaluate(rect(".m-tabbar"));
    // The scroll lands on whole pixels while the play area may start on a fraction of one.
    assert.ok(field.top >= topbar.bottom - 1, `pitch top ${field.top} is under the top bar bottom ${topbar.bottom}`);
    assert.ok(field.bottom <= tabbar.top, `pitch bottom ${field.bottom} is below the tab bar top ${tabbar.top}`);
    assert.ok(shoot.bottom <= tabbar.top, `shoot button bottom ${shoot.bottom} is below the tab bar top ${tabbar.top}`);
  } finally {
    await page.evaluate("localStorage.clear()").catch(() => {});
    await page.setViewport(1280, 900);
  }
});
