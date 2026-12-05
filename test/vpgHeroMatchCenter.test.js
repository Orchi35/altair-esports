import test from "node:test";
import assert from "node:assert/strict";
import { buildVpgHeroMatchCenter } from "../src/features/hero/vpgHeroMatchCenter.js";

const NOW = Date.parse("2026-12-05T12:00:00Z");
const hours = h => new Date(NOW + h * 3600000).toISOString();
const side = (name, slug) => ({ name, slug });
const match = (id, home, away, startsAt) => ({ id, homeTeam:home, awayTeam:away, score:null, startsAt, round:"1", competition:"VPG" });
const ALT = side("ALTAIR eSports", "ALTAIR-eSports");

test("picks the earliest ALTAIR fixture not older than two hours", () => {
  const data = { status:"live", fixtures:[
    match(1, ALT, side("Other", "other"), hours(48)),
    match(2, side("Old", "old"), ALT, hours(-3)),
    match(3, side("A", "a"), side("B", "b"), hours(1)),
  ] };
  const result = buildVpgHeroMatchCenter({ data, loading:false, failed:false, nowMs:NOW });
  assert.equal(result.meta.status, "live");
  assert.equal(result.nextMatch.startsAt, hours(48));
  assert.equal(result.nextMatch.competition, "VPG Elite B");
  assert.equal(result.nextMatch.timezone, "Europe/Istanbul");
  assert.equal(result.nextMatch.homeTeam.id, "altair-esports");
  assert.deepEqual(result.recentResults, []);
});

test("reports loading, error and empty status without data", () => {
  assert.equal(buildVpgHeroMatchCenter({ data:null, loading:true, nowMs:NOW }).meta.status, "loading");
  assert.equal(buildVpgHeroMatchCenter({ data:null, failed:true, nowMs:NOW }).meta.status, "error");
  const empty = buildVpgHeroMatchCenter({ data:null, nowMs:NOW });
  assert.equal(empty.meta.status, "empty");
  assert.equal(empty.nextMatch, null);
});
