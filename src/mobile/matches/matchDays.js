// Fixtures and results read as days: consecutive matches on the same Istanbul calendar day share one heading,
// and the days around today are named so the next one is found at a glance.
const TIMEZONE = "Europe/Istanbul";
const DAY_MS = 86400000;
const keyFormat = new Intl.DateTimeFormat("en-CA", { timeZone:TIMEZONE, year:"numeric", month:"2-digit", day:"2-digit" });

function dayKey(time) {
  return keyFormat.format(new Date(time));
}

export function groupMatchesByDay(matches, now = Date.now()) {
  const relative = { [dayKey(now - DAY_MS)]:"yesterday", [dayKey(now)]:"today", [dayKey(now + DAY_MS)]:"tomorrow" };
  const groups = [];
  for (const match of matches || []) {
    const time = Date.parse(match?.startsAt || "");
    const key = Number.isFinite(time) ? dayKey(time) : "tba";
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.matches.push(match);
      continue;
    }
    groups.push({
      key,
      date:key === "tba" ? null : new Date(time),
      relative:key === "tba" ? null : relative[key] || null,
      matches:[match],
    });
  }
  return groups;
}
