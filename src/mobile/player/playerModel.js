import { getAltairOutcome, isAltairTeam } from "../../features/match-center/matchOutcome.js";

const finite = (value) => (value === null || value === undefined || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null);

/** A match from ALTAIR's side: the opponent, ALTAIR's score first, the result; nothing when ALTAIR is not one side. */
export function fromAltairSide(match) {
  const altairHome = isAltairTeam(match?.homeTeam);
  const altairAway = isAltairTeam(match?.awayTeam);
  if (!match || altairHome === altairAway) return { opponent:null, score:null, outcome:null };
  const home = finite(match.score?.home);
  const away = finite(match.score?.away);
  return {
    opponent:(altairHome ? match.awayTeam?.name : match.homeTeam?.name) || null,
    score:home !== null && away !== null ? { own:altairHome ? home : away, other:altairHome ? away : home } : null,
    outcome:getAltairOutcome(match),
  };
}

// One match of the player's season, read from ALTAIR's side when the league feeds know the match.
function matchRow(stat, match) {
  const rating = finite(stat.match_rating);
  return {
    id:stat.id,
    startsAt:match?.startsAt || null,
    ...fromAltairSide(match),
    // VPG reports 0 when no rating was given: that is a missing rating, not a score.
    rating:rating ? rating : null,
    goals:finite(stat.goals) ?? 0,
    assists:finite(stat.assists) ?? 0,
    position:stat.position || null,
  };
}

/** The player's VPG matches, newest first; matches the feeds do not know (no date) go last. */
export function vpgMatchRows(matches, known) {
  const time = (row) => (row.startsAt ? Date.parse(row.startsAt) : -Infinity);
  return (matches || [])
    .map((stat) => matchRow(stat, known.get(stat.id)))
    .sort((a, b) => time(b) - time(a) || b.id - a.id);
}

/** The last `count` matches, oldest first, so the newest stands at the right of the form chart. */
export function ratingForm(rows, count = 10) {
  return rows.slice(0, count).reverse().map(({ id, rating, outcome, startsAt, opponent }) => ({ id, rating, outcome, startsAt, opponent }));
}

/** A season total over appearances, to one decimal; nothing without both. */
export function perMatch(total, apps) {
  const value = finite(total);
  if (value === null || !(apps > 0)) return null;
  return Math.round((value / apps) * 10) / 10;
}
