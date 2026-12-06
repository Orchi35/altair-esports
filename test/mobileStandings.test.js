import test from "node:test";
import assert from "node:assert/strict";
import { pointShare, standingsGaps } from "../src/mobile/matches/standingsModel.js";

const table = (points) => points.map((value, index) => ({ position:index + 1, name:`Team ${index + 1}`, points:value, isAltair:false }));

test("a team mid-table sees the gap to the leader, to the place above and over the place below", () => {
  const rows = table([98, 79, 73, 70, 68, 66, 66, 63]);
  assert.deepEqual(standingsGaps(rows, rows[5]), [
    { kind:"leader", position:1, points:32 },
    { kind:"above", position:5, points:2 },
    { kind:"below", position:7, points:0 },
  ]);
});

test("second place shows the leader once, then the place below", () => {
  const rows = table([98, 79, 73]);
  assert.deepEqual(standingsGaps(rows, rows[1]), [
    { kind:"leader", position:1, points:19 },
    { kind:"below", position:3, points:6 },
  ]);
});

test("the leader sees only its lead; the last place has nothing below", () => {
  const rows = table([98, 79, 73]);
  assert.deepEqual(standingsGaps(rows, rows[0]), [{ kind:"below", position:2, points:19 }]);
  assert.deepEqual(standingsGaps(rows, rows[2]), [
    { kind:"leader", position:1, points:25 },
    { kind:"above", position:2, points:6 },
  ]);
});

test("a gap is left out when either side has no points", () => {
  const rows = table([98, null, 73, 70]);
  assert.deepEqual(standingsGaps(rows, rows[2]), [
    { kind:"leader", position:1, points:25 },
    { kind:"below", position:4, points:3 },
  ]);
  assert.deepEqual(standingsGaps(rows, { ...rows[2], points:null }), []);
});

test("a row's share of the leader's points, kept between 0 and 1", () => {
  assert.equal(pointShare({ points:49 }, 98), 0.5);
  assert.equal(pointShare({ points:98 }, 98), 1);
  assert.equal(pointShare({ points:-3 }, 98), 0);
  assert.equal(pointShare({ points:null }, 98), 0);
  assert.equal(pointShare({ points:4 }, 0), 0, "no bars before anyone has a point");
});
