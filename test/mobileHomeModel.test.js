import test from "node:test";
import assert from "node:assert/strict";
import { selectForm } from "../src/mobile/home/homeModel.js";

const ALTAIR = { slug:"ALTAIR-eSports", name:"ALTAIR eSports" };
const other = (n) => ({ slug:`team-${n}`, name:`Team ${n}` });
const result = (day, own, theirs, home = true) => ({
  startsAt:`2026-11-${String(day).padStart(2, "0")}T20:00:00.000Z`,
  homeTeam:home ? ALTAIR : other(day),
  awayTeam:home ? other(day) : ALTAIR,
  score:home ? { home:own, away:theirs } : { home:theirs, away:own },
});

test("form is the newest five ALTAIR results, oldest first", () => {
  // Oldest first by date: W, L, D, W, W, L.
  const results = [result(1, 2, 0), result(2, 0, 1, false), result(3, 1, 1), result(4, 3, 2, false), result(5, 1, 0), result(6, 0, 2)];
  assert.deepEqual(selectForm({ results:[...results].reverse() }), ["L", "D", "W", "W", "L"]);
});

test("form ignores other teams' matches and matches without a score", () => {
  const results = [
    result(1, 2, 0),
    { startsAt:"2026-11-02T20:00:00.000Z", homeTeam:other(8), awayTeam:other(9), score:{ home:1, away:0 } },
    { ...result(3, 0, 0), score:null },
  ];
  assert.deepEqual(selectForm({ results }), ["W"]);
  assert.deepEqual(selectForm(null), []);
});
