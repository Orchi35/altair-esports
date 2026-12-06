import test from "node:test";
import assert from "node:assert/strict";
import { perMatch, ratingForm, vpgMatchRows } from "../src/mobile/player/playerModel.js";

const ALTAIR = { name:"ALTAIR eSports", slug:"ALTAIR-eSports" };
const team = (name) => ({ name, slug:name.toLowerCase() });
const known = new Map([
  [11, { id:11, startsAt:"2026-11-20T19:00:00.000Z", homeTeam:team("MBK FOLD"), awayTeam:ALTAIR, score:{ home:0, away:3 } }],
  [12, { id:12, startsAt:"2026-12-03T19:00:00.000Z", homeTeam:ALTAIR, awayTeam:team("R4P Rising"), score:{ home:0, away:1 } }],
  [13, { id:13, startsAt:"2026-11-27T19:00:00.000Z", homeTeam:team("GTZ Esports"), awayTeam:ALTAIR, score:{ home:1, away:1 } }],
]);
const stat = (id, extra = {}) => ({ id, position:"ST", match_rating:6.5, goals:0, assists:0, ...extra });

test("match rows come newest first, each from ALTAIR's side: the opponent, its score first, the outcome", () => {
  const rows = vpgMatchRows([stat(11, { goals:1 }), stat(12), stat(13, { assists:2 })], known);
  assert.deepEqual(rows.map((row) => [row.id, row.opponent, row.score, row.outcome]), [
    [12, "R4P Rising", { own:0, other:1 }, "loss"],
    [13, "GTZ Esports", { own:1, other:1 }, "draw"],
    [11, "MBK FOLD", { own:3, other:0 }, "win"],
  ]);
  assert.equal(rows[2].goals, 1);
  assert.equal(rows[1].assists, 2);
  assert.equal(rows[0].startsAt, "2026-12-03T19:00:00.000Z");
});

test("a rating of 0 is no rating, and a match the feeds do not know keeps its own row without opponent", () => {
  const rows = vpgMatchRows([stat(12, { match_rating:0 }), stat(99, { match_rating:"7.1" })], known);
  assert.equal(rows[0].rating, null);
  const unknown = rows.find((row) => row.id === 99);
  assert.deepEqual([unknown.opponent, unknown.score, unknown.outcome, unknown.startsAt, unknown.rating], [null, null, null, null, 7.1]);
  assert.equal(rows.at(-1).id, 99, "unknown dates sort last");
});

test("the form is the last ten matches oldest first, so the newest stands at the right", () => {
  const rows = vpgMatchRows(Array.from({ length:12 }, (_, index) => stat(100 + index, { match_rating:index + 1 })), new Map());
  const form = ratingForm(rows);
  assert.equal(form.length, 10);
  assert.deepEqual(form.map((item) => item.rating), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(ratingForm(rows, 3).map((item) => item.id), [109, 110, 111]);
});

test("per match is the total over appearances to one decimal, and nothing without both", () => {
  assert.equal(perMatch(415, 41), 10.1);
  assert.equal(perMatch(42, 41), 1);
  assert.equal(perMatch(0, 41), 0);
  assert.equal(perMatch(5, 0), null);
  assert.equal(perMatch(undefined, 41), null);
});
