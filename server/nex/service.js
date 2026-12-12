import { parseTeamFeed, TEAM_FEED } from "./teamFeed.js";
import { createNexFeed, readNexBackup } from "./liveSource.js";

export function createNexService({ fetchImpl = fetch, now = Date.now, readBackup } = {}) {
  return createNexFeed("league", async () => {
    const response = await fetchImpl(TEAM_FEED, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Nex HTTP ${response.status}`);
    const body = await response.text();
    if (body.length > 4_000_000) throw new Error("Nex feed too large");
    return parseTeamFeed(JSON.parse(body));
  }, { status: "unavailable", updatedAt: null, standings: [], fixtures: [], results: [] }, now, readBackup);
}

export const getNex = createNexService({ readBackup: () => readNexBackup("nex-super-lig.json") });
