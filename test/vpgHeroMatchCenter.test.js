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

test("orders both leagues by kickoff, preserving the Nex away side and source", () => {
  const data = { status:"fresh", fixtures:[match(1, ALT, side("VPG", "v"), hours(9))] };
  const club = side("ALTAIR eSports", "ALT");
  const other = side("Nex opponent", "NEX");
  const nex = { data:{ status:"stale", fixtures:[
    match(2, club, other, hours(12)),
    { ...match(3, other, club, hours(5)), sourceUrl:"https://nexleagues.com/leagues/nex-super-lig/matches/3", status:"Planlandı" },
    { ...match(4, club, other, hours(1)), status:"POSTPONED" },
    match(5, other, other, hours(2)),
    match(6, club, other, null),
  ] } };
  const next = buildVpgHeroMatchCenter({ data, nex, nowMs:NOW });
  assert.equal(next.nextMatch.competition, "Nex Leagues");
  assert.equal(next.nextMatch.awayTeam.id, "altair-esports");
  assert.equal(next.sourceUrl, nex.data.fixtures[1].sourceUrl);
  assert.equal(next.meta.status, "stale");
  const later = Date.parse(hours(8));
  assert.equal(buildVpgHeroMatchCenter({ data, nex, nowMs:later }).nextMatch.id, 1);
  assert.equal(buildVpgHeroMatchCenter({ failed:true, nex, nowMs:later }).nextMatch.id, 2);
  assert.equal(buildVpgHeroMatchCenter({ data, nex:{failed:true}, nowMs:NOW }).nextMatch.id, 1);
});

test("back-to-back fixtures replace the earlier broadcast on kickoff", () => {
  const data = { status:"fresh", fixtures:[match(1, ALT, side("VPG","v"), hours(1))] };
  const nex = { data:{ status:"fresh", fixtures:[0, 0.5].map(h =>
    match(h + 2, side("ALTAIR","ALT"), side("Away","a"), hours(h))) } };
  const at = h => buildVpgHeroMatchCenter({ data, nex, nowMs:Date.parse(hours(h)) }).nextMatch.id;
  assert.deepEqual([-1, 0.5, 1].map(at), [2, 2.5, 1]);
});
