// The penalty API returns entries best-first; keep only well-formed rows so a bad one never shows as a blank line.
export function topEntries(entries, count = 3) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => typeof entry?.playerId === "string" && entry.playerId.trim() !== "" && Number.isFinite(entry.score))
    .slice(0, count)
    .map((entry) => ({ playerId:entry.playerId, score:entry.score }));
}
