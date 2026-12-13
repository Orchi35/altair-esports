import {createNexFeed,readNexPage,readNexBackup} from "./liveSource.js";
import {getNex,readTeamFeed} from "./service.js";
import {nexSeason,timestamp} from "./teamFeed.js";
import {NEX_PLAYER_LINKS} from "./playerLinks.js";
import {NEX_ROSTER_SOURCE,parseNexRoster,parseNexPlayerMatches} from "./playerParser.js";

const profileIds = new Map(Object.entries(NEX_PLAYER_LINKS).map(([id, link]) => [link.slug, id]));

function bySlug(rows, identity) {
  const index = new Map();
  for (const row of rows) {
    const {publicSlug,playerName} = identity(row);
    if (typeof publicSlug !== "string" || !/^[\w-]+$/.test(publicSlug) ||
        !playerName?.trim() || index.has(publicSlug)) throw new Error("Invalid Nex player identity");
    index.set(publicSlug,row);
  }
  return index;
}

function count(value) {
  if (value == null) return null;
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid Nex player count");
  return value;
}

export function parseTeamRoster({data}) {
  const league = nexSeason(data);
  if (!Array.isArray(data.roster) || !data.roster.length || !Array.isArray(league.players) ||
      data.rosterTruncated || league.playersTruncated) throw new Error("Incomplete Nex player feed");
  const roster = bySlug(data.roster, row => row);
  const stats = bySlug(league.players, row => row.player);
  const players = [], formerPlayers = [];
  for (const id of new Set([...roster.keys(), ...stats.keys()])) {
    const member = roster.get(id);
    const row = stats.get(id);
    if (row && row.onCurrentRoster !== Boolean(member)) throw new Error("Conflicting Nex roster");
    const apps = count(row?.appearances);
    const ratedAppearances = count(row?.ratedAppearances);
    const rating = row?.averageRating;
    if (rating != null && (!/^\d+(\.\d+)?$/.test(String(rating)) || Number(rating) > 10))
      throw new Error("Invalid Nex rating");
    const player = {
      id, name: member?.playerName ?? row.player.playerName, position: member?.position ?? null,
      profileId: profileIds.get(id) ?? null, sourceUrl: `https://nexleagues.com/players/${id}`,
      apps, goals: count(row?.goals), assists: count(row?.assists), saves: count(row?.saves),
      cleanSheets: count(row?.cleanSheets), yellowCards: count(row?.yellowCards), redCards: count(row?.redCards),
      ratedAppearances, averageRating: rating == null ? null : Number(Number(rating).toFixed(2)),
      partialStats: ratedAppearances != null && apps != null && ratedAppearances < apps,
      passes: null, tackles: null, manOfMatch: null,
    };
    (member ? players : formerPlayers).push(player);
  }
  return {status:"fresh", updatedAt:timestamp(data.generatedAt), season:league.season.name,
    sourceUrl:NEX_ROSTER_SOURCE, players, formerPlayers};
}

export function createNexRosterService({fetchImpl=fetch,now=Date.now,readBackup}={}) {
  return createNexFeed("roster", async () => {
    const feed = await readTeamFeed(fetchImpl);
    if (feed.data?.revision >= 2 || feed.data?.roster) return parseTeamRoster(feed);
    // Legacy feed without a roster.
    const html = await readNexPage(NEX_ROSTER_SOURCE, fetchImpl);
    const roster = parseNexRoster(html, new Date(now()).toISOString());
    return { ...roster, players: roster.players.map(player => ({
      ...player, profileId: profileIds.get(player.id) ?? null,
    })) };
  }, { status:"unavailable", updatedAt:null, players:[] }, now, readBackup);
}
export const getNexRoster=createNexRosterService({ readBackup: () => readNexBackup("nex-roster.json") });

export function createNexPlayerService({rosterLoader=getNexRoster,leagueLoader=getNex,fetchImpl=fetch,now=Date.now}={}) {
  const cache=new Map(),pending=new Map();
  return async function load(id) {
    if(!/^[1-9]\d{0,9}$/.test(String(id))) return {status:"invalid",player:null};
    const link=NEX_PLAYER_LINKS[id];
    if(!link) return {status:"unlinked",player:null};
    const old=cache.get(String(id));
    if(old && now()-old.at<300000) return old.data;
    if(pending.has(String(id))) return pending.get(String(id));
    const task=(async()=>{
      try {
        const [roster,league,profile]=await Promise.all([
          rosterLoader(),leagueLoader(),readNexPage(`https://nexleagues.com/players/${link.slug}?view=istatistikler`,fetchImpl).catch(()=>null),
        ]);
        if(roster.status==="unavailable") throw new Error("Roster unavailable");
        const player=roster.players.find(row=>row.id===link.slug) ?? roster.formerPlayers?.find(row=>row.id===link.slug);
        if(!player) {
          if(roster.status==="stale") throw new Error("Stale roster");
          return {status:"not-in-roster",player:null};
        }
        let matches=[],matchesAvailable=false;
        if(profile && league.status!=="unavailable") try {matches=parseNexPlayerMatches(profile,link.slug,league.results);matchesAvailable=true;} catch { /* Never substitute team fixtures for player appearances. */ }
        const data={status:roster.status==="stale" || league.status==="stale"?"stale":"fresh",updatedAt:roster.updatedAt,season:roster.season,player:{...player,handle:link.handle,matches,matchesAvailable}};
        cache.set(String(id),{at:now(),data});
        return data;
      } catch {return old?{...old.data,status:"stale"}:{status:"unavailable",player:null};}
      finally {pending.delete(String(id));}
    })();
    pending.set(String(id),task);
    return task;
  };
}
export const getNexPlayer=createNexPlayerService();
