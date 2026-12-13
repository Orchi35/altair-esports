import { NEX_SOURCE } from "./parser.js";

export const TEAM_FEED = "https://nexleagues.com/api/public/teams/ALT/feed";

function natural(n) {
  return Number.isSafeInteger(n) && n >= 0;
}

export function timestamp(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new Error("Invalid Nex date");
  return new Date(value).toISOString();
}

function standing(row) {
  const { team, rank: position, played, wins: won, draws: drawn, losses: lost,
    goalsFor, goalsAgainst, goalDifference, points } = row;
  if (!team?.tag || !team.name?.trim() || ![position, played, won, drawn, lost, goalsFor, goalsAgainst].every(natural)
    || !position || played !== won + drawn + lost || goalsFor - goalsAgainst !== goalDifference
    || !Number.isSafeInteger(points)) throw new Error("Invalid Nex standing");
  return { slug: team.tag, name: team.name, position, played, won, drawn, lost, goalsFor, goalsAgainst, goalDifference, points };
}

export function nexSeason(data) {
  if (data?.version !== 1 || data.team?.tag !== "ALT") throw new Error("Invalid Nex team feed");
  const league = data.competitions.find(c => c.league.slug === "nex-super-lig" && c.season.key === "2026");
  if (!league?.season.name || !Array.isArray(league.fixtures)) throw new Error("Missing Nex season");
  return league;
}

export function parseTeamFeed({ data }) {
  const league = nexSeason(data);
  const standings = league.standings.map(standing).sort((a,b) => a.position - b.position);
  const teams = new Map(standings.map(({slug, name}) => [slug, {slug, name}]));
  if (!teams.has("ALT") || teams.size !== standings.length) throw new Error("Incomplete Nex standings");
  const fixtures = [], results = [], ids = new Set();
  for (const match of league.fixtures) {
    const { id, matchweek: round, status, score } = match;
    const homeTeam = teams.get(match.homeTeam?.tag);
    const awayTeam = teams.get(match.awayTeam?.tag);
    if (homeTeam?.slug !== "ALT" && awayTeam?.slug !== "ALT") continue;
    if (!homeTeam || !awayTeam || homeTeam === awayTeam || typeof id !== "string" || !/^[\w-]+$/.test(id)
      || ids.has(id) || !natural(round) || !round || typeof status !== "string" || !status)
      throw new Error("Invalid Nex fixture");
    ids.add(id);
    const finished = status === "COMPLETED";
    if (finished && (!natural(score?.home) || !natural(score?.away))) throw new Error("Missing Nex score");
    const date = match.kickoffAt ?? match.playedAt;
    (finished ? results : fixtures).push({
      id, round, startsAt: date == null ? null : timestamp(date), homeTeam, awayTeam,
      score: finished ? {home: score.home, away: score.away} : null,
      status: finished ? "Tamamlandı" : status === "SCHEDULED" ? "Planlandı" : status,
      sourceUrl: `${NEX_SOURCE}/matches/${id}`,
    });
  }
  if (!ids.size) throw new Error("Missing ALTAIR fixtures");
  fixtures.sort((a,b) => (a.startsAt || "9999").localeCompare(b.startsAt || "9999") || a.round - b.round);
  results.sort((a,b) => (b.startsAt || "").localeCompare(a.startsAt || "") || b.round - a.round);
  const stats = league.teamStats;
  const form = Array.isArray(stats?.form) && stats.form.every(item => ["W","D","L"].includes(item))
    ? stats.form.slice(-5) : [];
  const teamStats = { ...standings.find(row => row.slug === "ALT"), form,
    cleanSheets: natural(stats?.cleanSheets) ? stats.cleanSheets : null };
  return {teamStats, status: "fresh", updatedAt: timestamp(data.generatedAt), sourceUrl: NEX_SOURCE,
    season: league.season.name, standings, fixtures, results};
}
