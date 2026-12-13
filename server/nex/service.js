import { parseTeamFeed, TEAM_FEED } from "./teamFeed.js";
import { createNexFeed, readNexBackup } from "./liveSource.js";

// Both league and roster use the same upstream document on a cold profile request.
const pending = new WeakMap();
export function readTeamFeed(fetchImpl) {
  if (!pending.has(fetchImpl)) {
    const request = fetchImpl(TEAM_FEED, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    }).then(async response => {
      if (!response.ok) throw new Error(`Nex HTTP ${response.status}`);
      const body = await response.text();
      if (body.length > 4_000_000) throw new Error("Nex feed too large");
      return JSON.parse(body);
    }).finally(() => pending.delete(fetchImpl));
    pending.set(fetchImpl, request);
  }
  return pending.get(fetchImpl);
}

export function createNexService({ fetchImpl = fetch, now = Date.now, readBackup } = {}) {
  return createNexFeed("league", async () => {
    return parseTeamFeed(await readTeamFeed(fetchImpl));
  }, { status: "unavailable", updatedAt: null, standings: [], fixtures: [], results: [] }, now, readBackup);
}

export const getNex = createNexService({ readBackup: () => readNexBackup("nex-super-lig.json") });
