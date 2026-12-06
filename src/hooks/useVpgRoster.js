import { useSyncExternalStore } from "react";

const POLL_MS = 5 * 60 * 1000;
const REVALIDATE_MS = 60 * 1000;
const REQUEST_TIMEOUT_MS = 15 * 1000;
const initialSnapshot = Object.freeze({ data:null, loading:true, error:false });

// One roster for the whole page, like the Nex feeds in useNexData: every screen showing the VPG squad shares a
// request, and the last roster stays when they unmount, so a screen mounted again shows it at once while the
// first subscriber's mount refreshes it. Request, polling and error rules are the ones the per-mount hook had.
function createRosterStore(path) {
  let snapshot = initialSnapshot;
  let request = null;
  let lastAttempt = 0;
  let timer = null;
  const listeners = new Set();

  function publish(next) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function cancel() {
    if (!request) return;
    const current = request;
    request = null;
    clearTimeout(current.timeout);
    current.controller.abort();
  }

  // A retry restarts a request that is still running; other callers share it.
  function load({ restart = false } = {}) {
    if (request) {
      if (!restart) return;
      cancel();
    }
    lastAttempt = Date.now();
    const controller = new AbortController();
    const current = { controller, timeout:setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) };
    request = current;
    publish({ ...snapshot, loading:true });
    fetch(path, { cache:"no-store", signal:controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Roster unavailable");
        return response.json();
      })
      .then((next) => {
        if (!Array.isArray(next?.players)) throw new Error("Invalid roster");
        if (request === current) publish({ data:next, loading:false, error:next.status === "stale" });
      })
      .catch(() => {
        if (request === current) publish({ ...snapshot, loading:false, error:true });
      })
      .finally(() => {
        clearTimeout(current.timeout);
        if (request === current) request = null;
      });
  }

  function refreshVisible() {
    if (document.visibilityState === "visible" && Date.now() - lastAttempt >= REVALIDATE_MS) load();
  }

  function subscribe(listener) {
    listeners.add(listener);
    if (listeners.size === 1) {
      load();
      timer = setInterval(refreshVisible, POLL_MS);
      window.addEventListener("focus", refreshVisible);
      document.addEventListener("visibilitychange", refreshVisible);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size > 0) return;
      clearInterval(timer);
      timer = null;
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
      cancel();
    };
  }

  return {
    subscribe,
    getSnapshot:() => snapshot,
    getServerSnapshot:() => initialSnapshot,
    refetch:() => load({ restart:true }),
  };
}

export const vpgRosterStore = createRosterStore("/api/vpg-roster");

export function useVpgRoster() {
  const state = useSyncExternalStore(vpgRosterStore.subscribe, vpgRosterStore.getSnapshot, vpgRosterStore.getServerSnapshot);
  return { ...state, refetch:vpgRosterStore.refetch };
}
