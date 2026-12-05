import test from "node:test";
import assert from "node:assert/strict";
import { isKeyboardOpen } from "../src/mobile/shell/keyboard.js";
import { selectLastResult, selectStanding } from "../src/mobile/home/homeModel.js";

test("keyboard is open when the visual viewport shrinks by more than 150px", () => {
  assert.equal(isKeyboardOpen(500, 844), true);
  assert.equal(isKeyboardOpen(800, 844), false);
  assert.equal(isKeyboardOpen(844, 844), false);
});

const ALTAIR = { name:"ALTAIR eSports", slug:"ALTAIR-eSports" };
const team = (name) => ({ name, slug:name.replace(/\s+/g, "-") });
const played = (home, away, startsAt, score) => ({ homeTeam:home, awayTeam:away, startsAt, score });

test("last result picks the newest scored ALTAIR match", () => {
  const data = { results:[
    played(team("Old Rivals"), ALTAIR, "2026-11-20T20:00:00Z", { home:3, away:1 }),
    played(ALTAIR, team("MBK FOLD"), "2026-11-30T20:45:00Z", { home:2, away:1 }),
    played(ALTAIR, team("Unscored FC"), "2026-12-02T20:45:00Z", null),
    played(team("Other A"), team("Other B"), "2026-12-03T20:45:00Z", { home:0, away:0 }),
  ] };
  assert.deepEqual(selectLastResult(data), { opponent:"MBK FOLD", outcome:"W", score:{ own:2, other:1 } });
  const awayLoss = { results:[played(team("Old Rivals"), ALTAIR, "2026-11-20T20:00:00Z", { home:3, away:1 })] };
  assert.deepEqual(selectLastResult(awayLoss), { opponent:"Old Rivals", outcome:"L", score:{ own:1, other:3 } });
  assert.equal(selectLastResult({ results:[] }), null);
  assert.equal(selectLastResult(null), null);
});

test("standing finds ALTAIR and counts teams", () => {
  const standings = Array.from({ length:26 }, (_, index) => ({
    slug:index === 6 ? "ALTAIR-eSports" : `team-${index + 1}`,
    name:index === 6 ? "ALTAIR eSports" : `Team ${index + 1}`,
    position:index + 1,
    points:index === 6 ? 66 : 90 - index,
  }));
  assert.deepEqual(selectStanding({ standings }), { position:7, points:66, teams:26 });
  assert.equal(selectStanding({ standings:standings.filter((row) => row.slug !== "ALTAIR-eSports") }), null);
  assert.equal(selectStanding(null), null);
});
