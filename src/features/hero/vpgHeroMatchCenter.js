import { ALTAIR_TEAM } from "../../data/matchCenter.js";

const KICKOFF_WINDOW = 2 * 60 * 60 * 1000;

function candidates(data, slug, competition, nowMs) {
  return (data?.fixtures || [])
    .filter(match => !match.score && Date.parse(match.startsAt) >= nowMs - KICKOFF_WINDOW
      && (match.homeTeam?.slug === slug || match.awayTeam?.slug === slug)
      && (slug !== "ALT" || !match.status || ["Planlandı", "SCHEDULED", "LIVE", "IN_PROGRESS"].includes(match.status)))
    .map(match => ({ match, slug, competition, data }));
}

export function buildVpgHeroMatchCenter({ data, loading, failed, nowMs, nex = {} }) {
  const fixtures = [
    ...candidates(data, "ALTAIR-eSports", "VPG Elite B", nowMs),
    ...candidates(nex.data, "ALT", "Nex Leagues", nowMs),
  ].sort((a, b) => Date.parse(a.match.startsAt) - Date.parse(b.match.startsAt));
  // A later kickoff supersedes the previous broadcast even before scores arrive.
  const first = fixtures.filter(item => Date.parse(item.match.startsAt) <= nowMs).at(-1) || fixtures[0];

  const team = value => value.slug === first.slug
    ? { ...ALTAIR_TEAM }
    : { id:value.slug, name:value.name, shortName:value.name };
  const pending = (!data && loading) || (!nex.data && nex.loading);
  const status = first ? first.data.status : pending ? "loading"
    : data?.status || nex.data?.status || (failed || nex.failed ? "error" : "empty");
  return {
    meta:{ status },
    nextMatch:first ? {
      ...first.match,
      homeTeam:team(first.match.homeTeam),
      awayTeam:team(first.match.awayTeam),
      status:"scheduled", broadcastOnKickoff:true,
      competition:first.competition, timezone:"Europe/Istanbul",
    } : null,
    sourceUrl:first?.slug === "ALT"
      ? first.match.sourceUrl || "https://nexleagues.com/leagues/nex-super-lig"
      : "https://virtualprogaming.com/team/ALTAIR-eSports/matches",
    recentResults:[],
  };
}
