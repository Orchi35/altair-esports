import { ALTAIR_TEAM } from "../../data/matchCenter.js";

const ALTAIR_SLUG = "ALTAIR-eSports";

export function buildVpgHeroMatchCenter({ data, loading, failed, nowMs }) {
  const latest = [...(data?.fixtures || [])].filter(match => Date.parse(match.startsAt) >= nowMs - 2 * 60 * 60 * 1000 && (match.homeTeam.slug === ALTAIR_SLUG || match.awayTeam.slug === ALTAIR_SLUG)).sort((a,b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  const team = value => value.slug === ALTAIR_SLUG ? { ...ALTAIR_TEAM } : { id:value.slug, name:value.name, shortName:value.name };
  return {
    meta:{ status:data ? data.status : loading ? "loading" : failed ? "error" : "empty" },
    nextMatch:latest ? { ...latest, homeTeam:team(latest.homeTeam), awayTeam:team(latest.awayTeam), status:"scheduled", broadcastOnKickoff:true, competition:"VPG Elite B", timezone:"Europe/Istanbul" } : null,
    recentResults:[],
  };
}
