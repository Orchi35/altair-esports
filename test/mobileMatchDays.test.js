import test from "node:test";
import assert from "node:assert/strict";
import { groupMatchesByDay } from "../src/mobile/matches/matchDays.js";

const NOW = Date.parse("2026-12-06T12:00:00.000Z"); // Sunday 6 December, Istanbul

test("matches group by Istanbul day, in their own order, with today, tomorrow and yesterday named", () => {
  const groups = groupMatchesByDay([
    { id:1, startsAt:"2026-12-05T19:00:00.000Z" },
    { id:2, startsAt:"2026-12-06T17:00:00.000Z" },
    { id:3, startsAt:"2026-12-06T20:45:00.000Z" }, // 23:45 in Istanbul, still the 6th
    { id:4, startsAt:"2026-12-06T21:15:00.000Z" }, // 00:15 on the 7th in Istanbul
    { id:5, startsAt:"2026-12-09T20:45:00.000Z" },
  ], NOW);
  assert.deepEqual(groups.map((group) => [group.key, group.relative, group.matches.map((match) => match.id)]), [
    ["2026-12-05", "yesterday", [1]],
    ["2026-12-06", "today", [2, 3]],
    ["2026-12-07", "tomorrow", [4]],
    ["2026-12-09", null, [5]],
  ]);
  assert.ok(groups[0].date instanceof Date);
});

test("a match without a usable date goes in one group of its own with no date", () => {
  const groups = groupMatchesByDay([{ id:1, startsAt:null }, { id:2, startsAt:"nope" }, { id:3, startsAt:"2026-12-09T20:45:00.000Z" }], NOW);
  assert.deepEqual(groups.map((group) => [group.key, group.date, group.matches.length]), [["tba", null, 2], ["2026-12-09", groups[1].date, 1]]);
  assert.deepEqual(groupMatchesByDay([], NOW), []);
});
