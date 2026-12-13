const ALTAIR_SLUG = "ALTAIR-eSports";

const isAltair = (side) => side?.slug === ALTAIR_SLUG;

// Same rule as QuickTeamStatus: the newest ALTAIR match that has a score.
export function selectLastResult(vpgData) {
  const latest = [...(vpgData?.results || [])]
    .filter((match) => match?.score && !(Date.parse(match.startsAt) > Date.parse(vpgData?.updatedAt)) && (isAltair(match.homeTeam) || isAltair(match.awayTeam)))
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))[0];
  if (!latest) return null;
  const home = isAltair(latest.homeTeam);
  const own = Number(home ? latest.score.home : latest.score.away);
  const other = Number(home ? latest.score.away : latest.score.home);
  if (!Number.isFinite(own) || !Number.isFinite(other)) return null;
  return {
    opponent:home ? latest.awayTeam.name : latest.homeTeam.name,
    outcome:own > other ? "W" : own < other ? "L" : "D",
    score:{ own, other },
  };
}

export function selectStanding(vpgData) {
  const rows = vpgData?.standings || [];
  const row = rows.find((item) => item?.slug === ALTAIR_SLUG);
  if (!row) return null;
  const position = Number(row.position);
  const points = Number(row.points);
  if (!Number.isFinite(position) || !Number.isFinite(points)) return null;
  return { position, points, teams:rows.length };
}

// The desktop's form guide: the newest five ALTAIR results with a score, read oldest to newest.
export function selectForm(vpgData) {
  return [...(vpgData?.results || [])]
    .filter((match) => match?.score && !(Date.parse(match.startsAt) > Date.parse(vpgData?.updatedAt)) && (isAltair(match.homeTeam) || isAltair(match.awayTeam)))
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .slice(0, 5)
    .map((match) => {
      const home = isAltair(match.homeTeam);
      const own = Number(home ? match.score.home : match.score.away);
      const other = Number(home ? match.score.away : match.score.home);
      return own > other ? "W" : own < other ? "L" : "D";
    })
    .reverse();
}

// An opponent's mark when the feed has no logo: a short name as written ("MBK"), otherwise the first letters of the
// first two words ("TSV Buchbach" → "TB"), or the first two letters of a one-word name.
export function teamMonogram(team) {
  const short = String(team?.shortName || "").trim();
  if (short && !/\s/.test(short) && short.length <= 3) return short.toLocaleUpperCase("tr");
  const words = String(team?.name || short).match(/[\p{L}\p{N}]+/gu) || [];
  if (!words.length) return "?";
  const mark = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return mark.toLocaleUpperCase("tr");
}
