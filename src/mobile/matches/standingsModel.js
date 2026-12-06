const hasPoints = (row) => Number.isFinite(row?.points);

/**
 * The race around one team: how far it is from the leader, from the place above and over the place below.
 * The leader appears once (for second place it is also the place above); a side without points is left out.
 * @returns {{kind:"leader"|"above"|"below", position:number, points:number}[]}
 */
export function standingsGaps(rows, team) {
  if (!hasPoints(team) || !Number.isFinite(team.position)) return [];
  const at = (position) => rows.find((row) => row.position === position);
  const gaps = [];
  const leader = at(1);
  if (team.position > 1 && hasPoints(leader)) gaps.push({ kind:"leader", position:1, points:leader.points - team.points });
  const above = at(team.position - 1);
  if (team.position > 2 && hasPoints(above)) gaps.push({ kind:"above", position:above.position, points:above.points - team.points });
  const below = at(team.position + 1);
  if (hasPoints(below)) gaps.push({ kind:"below", position:below.position, points:team.points - below.points });
  return gaps;
}

/** A row's points as a share of the leader's, between 0 and 1; nothing before anyone has a point. */
export function pointShare(row, max) {
  if (!hasPoints(row) || !(max > 0)) return 0;
  return Math.min(1, Math.max(0, row.points / max));
}
