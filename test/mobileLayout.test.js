import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

// A media query list whose result the test sets, firing "change" like the browser does.
function fakeQuery(matches) {
  const listeners = new Set();
  return {
    matches,
    addEventListener:(_type, fn) => listeners.add(fn),
    removeEventListener:(_type, fn) => listeners.delete(fn),
    set(value) {
      this.matches = value;
      listeners.forEach((fn) => fn());
    },
    listeners,
  };
}

test("the layout follows the 900 px query but ignores changes while printing", async () => {
  const layout = fakeQuery(false);
  const print = fakeQuery(false);
  globalThis.window = { matchMedia:(query) => (query === "print" ? print : layout) };
  const { MOBILE_LAYOUT_QUERY, readMobileLayout, watchMobileLayout } = await import("../src/mobile/useIsMobileLayout.js");
  assert.equal(MOBILE_LAYOUT_QUERY, "(max-width: 900px)");
  assert.equal(readMobileLayout(), false);

  const seen = [];
  const stop = watchMobileLayout((value) => seen.push(value));
  assert.deepEqual(seen, [false], "reports the current layout once on start");

  layout.set(true);
  assert.deepEqual(seen, [false, true], "a real resize swaps the layout");

  // Printing a phone-width page can flip the width query; the tree must not remount for the print.
  print.set(true);
  layout.set(false);
  layout.set(true);
  assert.deepEqual(seen, [false, true], "no swap while printing");
  print.set(false);
  assert.deepEqual(seen, [false, true, true], "after printing the current layout is read again");

  stop();
  assert.equal(layout.listeners.size, 0);
  assert.equal(print.listeners.size, 0);
  delete globalThis.window;
});

test("phones start loading the mobile shell as soon as the app module loads", () => {
  const app = fs.readFileSync(new URL("../src/app/App.jsx", import.meta.url), "utf8");
  assert.match(app, /readMobileLayout\(\) \? loadMobileApp\(\) : null/);
  assert.match(app, /lazy\(\(\) => earlyMobileApp \?\? loadMobileApp\(\)\)/);
});
