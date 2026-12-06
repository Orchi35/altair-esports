// The penalty API returns entries best-first; keep only well-formed rows so a bad one never shows as a blank line.
export function topEntries(entries, count = 3) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => typeof entry?.playerId === "string" && entry.playerId.trim() !== "" && Number.isFinite(entry.score))
    .slice(0, count)
    .map((entry) => ({ playerId:entry.playerId, score:entry.score }));
}

// The weekly top for the Play tab. Never throws: any failure, a non-ok answer or a malformed body is "no ranking".
export async function loadWeeklyLeaders(fetchImpl, signal, count = 3) {
  try {
    const response = await fetchImpl("/api/penalty?period=week", { signal });
    if (!response.ok) return [];
    const data = await response.json();
    return topEntries(data?.entries, count);
  } catch {
    return [];
  }
}
