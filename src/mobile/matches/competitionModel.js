import { getRoutePath } from "../../app/routes.js";
import { ACTIVE_COMPETITION } from "../../config/competition.js";
import { createMatchSlug } from "../../content/matches/index.js";
import { ALTAIR_TEAM } from "../../data/matchCenter.js";
import { MATCH_VIEWS } from "../../features/match-center/matchViews.js";

// The three phone views are the desktop match centre's views.
export { MATCH_VIEWS };

/** The four competitions a phone can show. `source` names the feed in the `sources` object. */
export const COMPETITIONS = Object.freeze([
  Object.freeze({ id:"vpg-elite", label:Object.freeze({ tr:"VPG · Elite B", en:"VPG · Elite B" }), source:"vpg" }),
  Object.freeze({ id:"vpg-cup", label:Object.freeze({ tr:"VPG · European Pro Series HT", en:"VPG · European Pro Series HT" }), source:"vpgCup" }),
  Object.freeze({ id:"nex", label:Object.freeze({ tr:"Nex Süper Lig", en:"Nex Süper Lig" }), source:"nex" }),
  Object.freeze({ id:"eml-archive", label:Object.freeze({ tr:"EML FC26 Yaz Ligi (arşiv)", en:"EML FC26 Summer League (archive)" }), source:"matchCenter" }),
]);

export const DEFAULT_COMPETITION = COMPETITIONS[0].id;

export function getCompetition(id) {
  return COMPETITIONS.find((competition) => competition.id === id) || COMPETITIONS[0];
}

// The competition the Matches screen opens on: the last one picked, kept for the page's lifetime so a trip to
// another tab comes back to it. A link into Matches for one competition (Home's league row) picks it first.
let rememberedCompetition = DEFAULT_COMPETITION;
export const getRememberedCompetition = () => rememberedCompetition;
export function rememberCompetition(id) {
  rememberedCompetition = getCompetition(id).id;
}

// Same source pages the desktop match centre links to.
const VPG_TEAM_MATCHES = "https://virtualprogaming.com/team/ALTAIR-eSports/matches";
const VPG_ELITE_TABLE = "https://virtualprogaming.com/league/Elite-B";
const NEX_LEAGUE = "https://nexleagues.com/leagues/nex-super-lig";
const VPG_ALTAIR = "ALTAIR-eSports";
const NEX_ALTAIR = "ALT";

const toNumber = (value) => (value === null || value === undefined || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null);
const byDate = (direction) => (left, right) => direction * ((Date.parse(left.startsAt) || 0) - (Date.parse(right.startsAt) || 0));

function standingRow(row, name, isAltair) {
  return {
    position:toNumber(row.position),
    name,
    played:toNumber(row.played),
    goalDifference:toNumber(row.goalDifference),
    points:toNumber(row.points),
    isAltair,
    won:toNumber(row.won),
    drawn:toNumber(row.drawn),
    lost:toNumber(row.lost),
    goalsFor:toNumber(row.goalsFor),
    goalsAgainst:toNumber(row.goalsAgainst),
  };
}

function outcomeFor(score, isAltairHome, isAltairAway) {
  const home = toNumber(score?.home);
  const away = toNumber(score?.away);
  if (home === null || away === null || isAltairHome === isAltairAway) return null;
  const own = isAltairHome ? home : away;
  const other = isAltairHome ? away : home;
  return own > other ? "win" : own < other ? "loss" : "draw";
}

function matchRow({ id, href, external, startsAt, home, away, score, isAltairHome, isAltairAway }) {
  const scored = score && toNumber(score.home) !== null && toNumber(score.away) !== null
    ? { home:toNumber(score.home), away:toNumber(score.away) }
    : null;
  return {
    id,
    href,
    external,
    startsAt:startsAt || null,
    home,
    away,
    score:scored,
    isAltairHome,
    isAltairAway,
    outcome:outcomeFor(scored, isAltairHome, isAltairAway),
  };
}

function feedStatus(feed) {
  if (!feed?.data) return feed?.failed ? "unavailable" : "loading";
  return feed.data.status === "unavailable" ? "unavailable" : "ready";
}

function empty(status, sourceUrl) {
  return { status, stale:false, rows:[], matches:[], updatedAt:null, sourceUrl };
}

// VPG league and cup share a feed shape: { status, updatedAt, standings, fixtures, results }.
function selectVpg(feed, view, locale, cup) {
  const sourceUrl = !cup && view === "standings" ? VPG_ELITE_TABLE : VPG_TEAM_MATCHES;
  const status = feedStatus(feed);
  if (status !== "ready") return empty(status, sourceUrl);
  const { data } = feed;
  const result = {
    status,
    stale:Boolean(feed.failed) || data.status === "stale",
    rows:[],
    matches:[],
    updatedAt:data.updatedAt || null,
    sourceUrl,
  };
  if (view === "standings") {
    result.rows = (data.standings || []).map((row) => standingRow(row, row.name, row.slug === VPG_ALTAIR));
    return result;
  }
  result.matches = [...(data[view] || [])]
    .sort(byDate(view === "results" ? -1 : 1))
    .map((match) => matchRow({
      id:match.id,
      href:getRoutePath("match-detail", locale, `match-vpg-${match.id}`),
      external:false,
      startsAt:match.startsAt,
      home:match.homeTeam?.name || "",
      away:match.awayTeam?.name || "",
      score:view === "results" ? match.score : null,
      isAltairHome:match.homeTeam?.slug === VPG_ALTAIR,
      isAltairAway:match.awayTeam?.slug === VPG_ALTAIR,
    }));
  return result;
}

// Nex: only ALTAIR's matches, each opening its page on Nex, like NexCompetition.
function selectNex(feed, view) {
  const status = feedStatus(feed);
  if (status !== "ready") return empty(status, NEX_LEAGUE);
  const { data } = feed;
  const result = {
    status,
    stale:Boolean(feed.failed) || data.status === "stale",
    rows:[],
    matches:[],
    updatedAt:data.updatedAt || null,
    sourceUrl:NEX_LEAGUE,
  };
  if (view === "standings") {
    result.rows = (data.standings || []).map((row) => standingRow(row, row.name, row.slug === NEX_ALTAIR));
    return result;
  }
  result.matches = (data[view] || [])
    .filter((match) => match.homeTeam?.slug === NEX_ALTAIR || match.awayTeam?.slug === NEX_ALTAIR)
    .map((match) => matchRow({
      id:match.id,
      href:match.sourceUrl || NEX_LEAGUE,
      external:true,
      startsAt:match.startsAt,
      home:match.homeTeam?.name || "",
      away:match.awayTeam?.name || "",
      score:view === "results" ? match.score : null,
      isAltairHome:match.homeTeam?.slug === NEX_ALTAIR,
      isAltairAway:match.awayTeam?.slug === NEX_ALTAIR,
    }));
  return result;
}

const ARCHIVE_UNAVAILABLE = new Set(["unavailable", "error"]);

// EML archive: the match-centre snapshot, read the way the desktop archive panels read it. Fixtures are the
// whole season (seasonMatches, the season is over), results the latest finished matches, and a score only
// counts once the match is finished, like toArchiveRow.
function selectArchive(feed, view, locale) {
  const matchCenter = feed?.data;
  const sourceUrl = ACTIVE_COMPETITION.url;
  const metaStatus = matchCenter?.meta?.status || "loading";
  if (metaStatus === "loading") return empty("loading", sourceUrl);
  if (ARCHIVE_UNAVAILABLE.has(metaStatus)) return empty("unavailable", sourceUrl);
  const result = {
    status:"ready",
    stale:metaStatus === "stale",
    rows:[],
    matches:[],
    updatedAt:matchCenter.meta.lastSuccessfulAt || null,
    sourceUrl,
  };
  if (view === "standings") {
    result.rows = (matchCenter.standings || []).map((row) => standingRow(row, row.team?.name || "", row.team?.id === ALTAIR_TEAM.id));
    return result;
  }
  const list = view === "results" ? matchCenter.recentResults : matchCenter.seasonMatches;
  result.matches = (list || []).map((match) => matchRow({
    id:match.id,
    href:getRoutePath("match-detail", locale, createMatchSlug(match)),
    external:false,
    startsAt:match.startsAt,
    home:match.homeTeam?.name || "",
    away:match.awayTeam?.name || "",
    score:match.status === "finished" ? match.score : null,
    isAltairHome:match.homeTeam?.id === ALTAIR_TEAM.id,
    isAltairAway:match.awayTeam?.id === ALTAIR_TEAM.id,
  }));
  return result;
}

/**
 * One competition and one view as plain rows for the phone screen.
 * `sources` holds the hook states by feed: { vpg, vpgCup, nex } as { data, loading, failed },
 * and { matchCenter:{ data } } for the EML archive.
 */
export function selectCompetitionView(id, view, sources, locale) {
  const competition = getCompetition(id);
  const safeView = MATCH_VIEWS.includes(view) ? view : "standings";
  const feed = sources?.[competition.source];
  if (competition.id === "nex") return selectNex(feed, safeView);
  if (competition.id === "eml-archive") return selectArchive(feed, safeView, locale);
  return selectVpg(feed, safeView, locale, competition.id === "vpg-cup");
}
