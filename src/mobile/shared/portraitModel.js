export function mostAppearances(players) {
  let best = null;
  for (const player of players || []) {
    if (!Number.isFinite(player?.apps) || player.apps <= 0) continue;
    if (!best || player.apps > best.apps) best = player;
  }
  return best;
}

export function initials(name) {
  return String(name || "").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "AL";
}
