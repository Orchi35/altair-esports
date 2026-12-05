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
