import assert from "node:assert/strict";
import test from "node:test";

// Minimal browser globals for the store: event targets for focus and visibility, and a scripted fetch.
function installBrowser() {
  const listeners = new Map();
  const target = () => ({
    addEventListener:(type, fn) => listeners.set(type, fn),
    removeEventListener:(type) => listeners.delete(type),
  });
  globalThis.window = target();
  globalThis.document = { ...target(), visibilityState:"visible" };
  const calls = [];
  globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
    calls.push({ url, signal, resolve, reject });
    signal.addEventListener("abort", () => reject(new Error("aborted")));
  });
  return { calls, listeners };
}

const respond = (call, body, ok = true) => call.resolve({ ok, json:async () => body });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const roster = { status:"fresh", players:[{ id:1, name:"A" }] };

test("the VPG roster is shared and kept between mounts", async () => {
  const browser = installBrowser();
  const { vpgRosterStore:store } = await import(`../src/hooks/useVpgRoster.js?case=${Date.now()}`);
  assert.deepEqual(store.getSnapshot(), { data:null, loading:true, error:false });

  // The first subscriber starts one request; a second subscriber shares it.
  const first = store.subscribe(() => {});
  const second = store.subscribe(() => {});
  assert.equal(browser.calls.length, 1);
  assert.equal(browser.calls[0].url, "/api/vpg-roster");
  respond(browser.calls[0], roster);
  await settle();
  assert.deepEqual(store.getSnapshot(), { data:roster, loading:false, error:false });

  // With every screen gone the data stays, so the next mount shows it at once while it refreshes.
  first();
  second();
  const third = store.subscribe(() => {});
  assert.equal(store.getSnapshot().data, roster);
  assert.equal(store.getSnapshot().loading, true);
  assert.equal(browser.calls.length, 2);

  // A failed refresh keeps the last roster and marks it as an error (stale), as the per-mount hook did.
  respond(browser.calls[1], {}, false);
  await settle();
  assert.deepEqual(store.getSnapshot(), { data:roster, loading:false, error:true });

  // A stale feed is shown with the error flag; a malformed one is an error.
  store.refetch();
  respond(browser.calls[2], { status:"stale", players:[] });
  await settle();
  assert.deepEqual(store.getSnapshot(), { data:{ status:"stale", players:[] }, loading:false, error:true });
  store.refetch();
  respond(browser.calls[3], { players:"nope" });
  await settle();
  assert.equal(store.getSnapshot().error, true);
  assert.deepEqual(store.getSnapshot().data, { status:"stale", players:[] });
  third();
});

test("retry restarts a request that is still running", async () => {
  const browser = installBrowser();
  const { vpgRosterStore:store } = await import(`../src/hooks/useVpgRoster.js?case=retry-${Date.now()}`);
  const stop = store.subscribe(() => {});
  store.refetch();
  assert.equal(browser.calls.length, 2);
  assert.equal(browser.calls[0].signal.aborted, true);
  respond(browser.calls[1], roster);
  await settle();
  assert.deepEqual(store.getSnapshot(), { data:roster, loading:false, error:false });
  // The last subscriber leaving aborts a request in flight and removes the refresh listeners.
  store.refetch();
  stop();
  assert.equal(browser.calls[2].signal.aborted, true);
  assert.equal(browser.listeners.size, 0);
});
