import test from "node:test";
import assert from "node:assert/strict";
import { isKeyboardOpen } from "../src/mobile/shell/keyboard.js";
import { selectLastResult, selectStanding } from "../src/mobile/home/homeModel.js";
import { loadWeeklyLeaders, topEntries } from "../src/mobile/play/leaderboardModel.js";
import { COMPETITIONS, DEFAULT_COMPETITION, getRememberedCompetition, rememberCompetition, selectCompetitionView } from "../src/mobile/matches/competitionModel.js";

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

// Matches: one model turns each competition feed into the same rows.

const vpgStanding = (index) => ({
  position:index + 1,
  name:index === 6 ? "ALTAIR eSports" : `Team ${index + 1}`,
  slug:index === 6 ? "ALTAIR-eSports" : `team-${index + 1}`,
  played:37,
  won:20,
  drawn:6,
  lost:11,
  goalDifference:index === 6 ? 23 : 30 - index,
  points:index === 6 ? 66 : 98 - index,
});
const fixtureWith26Rows = {
  status:"fresh",
  updatedAt:"2026-12-05T21:19:45.259Z",
  standings:Array.from({ length:26 }, (_, index) => vpgStanding(index)),
  fixtures:[
    { id:2, startsAt:"2026-12-09T20:45:00.000Z", homeTeam:{ name:"TSV Buchbach", slug:"TSV-Buchbach" }, awayTeam:ALTAIR, score:null, round:39 },
    { id:1, startsAt:"2026-12-07T20:45:00.000Z", homeTeam:ALTAIR, awayTeam:{ name:"MBK FOLD", slug:"MBK-FOLD" }, score:null, round:38 },
  ],
  results:[
    { id:9, startsAt:"2026-11-30T20:45:00.000Z", homeTeam:ALTAIR, awayTeam:{ name:"LR x", slug:"LR-x" }, score:{ home:2, away:1 }, round:37 },
  ],
};

test("competitions are the four phone choices", () => {
  assert.deepEqual(COMPETITIONS.map((competition) => competition.id), ["vpg-elite", "vpg-cup", "nex", "eml-archive"]);
  assert.equal(COMPETITIONS[0].label.tr, "VPG · Elite B");
  assert.equal(COMPETITIONS[1].label.en, "VPG · European Pro Series HT");
  assert.equal(COMPETITIONS[2].label.tr, "Nex Süper Lig");
  assert.equal(COMPETITIONS[3].label.tr, "EML FC26 Yaz Ligi (arşiv)");
  assert.equal(COMPETITIONS[3].label.en, "EML FC26 Summer League (archive)");
});

test("standings normalise and flag ALTAIR", () => {
  const view = selectCompetitionView("vpg-elite", "standings", { vpg:{ data:fixtureWith26Rows } }, "tr");
  assert.equal(view.status, "ready");
  assert.equal(view.rows.length, 26);
  assert.equal(view.rows[6].isAltair, true);
  assert.equal(view.rows.filter((row) => row.isAltair).length, 1);
  assert.deepEqual(view.rows[6], {
    position:7, name:"ALTAIR eSports", played:37, goalDifference:23, points:66, isAltair:true,
    won:20, drawn:6, lost:11, goalsFor:null, goalsAgainst:null,
  });
  assert.equal(view.updatedAt, "2026-12-05T21:19:45.259Z");
  assert.equal(view.sourceUrl, "https://virtualprogaming.com/league/Elite-B");
  assert.equal(view.stale, false);
});

test("missing data is loading, failed data is unavailable", () => {
  assert.equal(selectCompetitionView("vpg-elite", "standings", { vpg:{ data:null, loading:true } }, "tr").status, "loading");
  assert.equal(selectCompetitionView("vpg-elite", "standings", { vpg:{ data:null, failed:true } }, "tr").status, "unavailable");
  assert.equal(selectCompetitionView("vpg-cup", "fixtures", {}, "tr").status, "loading");
  const stale = selectCompetitionView("vpg-elite", "standings", { vpg:{ data:{ ...fixtureWith26Rows, status:"stale" }, failed:true } }, "tr");
  assert.equal(stale.status, "ready", "a stale snapshot is still shown");
  assert.equal(stale.stale, true);
  const unavailable = selectCompetitionView("vpg-elite", "standings", { vpg:{ data:{ status:"unavailable", updatedAt:null, standings:[], fixtures:[], results:[] } } }, "tr");
  assert.equal(unavailable.status, "unavailable");
  assert.deepEqual(unavailable.rows, []);
});

test("vpg match rows link to the localized detail route", () => {
  const en = selectCompetitionView("vpg-elite", "fixtures", { vpg:{ data:fixtureWith26Rows } }, "en");
  assert.equal(en.status, "ready");
  assert.deepEqual(en.matches.map((match) => match.id), [1, 2], "fixtures run soonest first");
  assert.equal(en.matches[0].href, "/en/matches/match-vpg-1");
  assert.equal(en.matches[0].external, false);
  assert.equal(en.matches[0].isAltairHome, true);
  assert.equal(en.matches[0].home, "ALTAIR eSports");
  assert.equal(en.matches[0].away, "MBK FOLD");
  assert.equal(en.matches[0].score, null);
  assert.equal(en.matches[1].isAltairHome, false);
  assert.equal(en.sourceUrl, "https://virtualprogaming.com/team/ALTAIR-eSports/matches");
  const tr = selectCompetitionView("vpg-elite", "results", { vpg:{ data:fixtureWith26Rows } }, "tr");
  assert.equal(tr.matches[0].href, "/tr/maclar/match-vpg-9");
  assert.deepEqual(tr.matches[0].score, { home:2, away:1 });
  assert.equal(tr.matches[0].outcome, "win");
});

const NEX_ALT = { slug:"ALT", name:"ALTAIR eSports" };
const nexMatch = (id, home, away, score = null) => ({
  id, round:id, startsAt:`2026-12-0${id}T19:00:00.000Z`, homeTeam:home, awayTeam:away, score,
  status:score ? "finished" : "scheduled", sourceUrl:`https://nexleagues.com/leagues/nex-super-lig/matches/${id}`,
});

test("nex matches are ALTAIR-only and external", () => {
  const other = { slug:"OTH", name:"Other FC" };
  const third = { slug:"THR", name:"Third FC" };
  const data = {
    status:"fresh",
    updatedAt:"2026-12-05T20:00:00.000Z",
    standings:[
      { slug:"OTH", name:"Other FC", position:1, played:3, won:3, drawn:0, lost:0, goalsFor:9, goalsAgainst:2, goalDifference:7, points:9 },
      { slug:"ALT", name:"ALTAIR eSports", position:2, played:3, won:2, drawn:0, lost:1, goalsFor:6, goalsAgainst:3, goalDifference:3, points:6 },
    ],
    fixtures:[nexMatch(1, NEX_ALT, other), nexMatch(2, other, third), nexMatch(3, third, NEX_ALT)],
    results:[nexMatch(4, other, NEX_ALT, { home:1, away:1 }), nexMatch(5, third, other, { home:2, away:0 })],
  };
  const fixtures = selectCompetitionView("nex", "fixtures", { nex:{ data } }, "tr");
  assert.deepEqual(fixtures.matches.map((match) => match.id), [1, 3]);
  for (const match of fixtures.matches) {
    assert.equal(match.external, true);
    assert.ok(match.home === "ALTAIR eSports" || match.away === "ALTAIR eSports", "involves ALT");
    assert.equal(match.href, `https://nexleagues.com/leagues/nex-super-lig/matches/${match.id}`);
  }
  const results = selectCompetitionView("nex", "results", { nex:{ data } }, "tr");
  assert.deepEqual(results.matches.map((match) => match.id), [4]);
  assert.equal(results.matches[0].outcome, "draw");
  assert.equal(results.sourceUrl, "https://nexleagues.com/leagues/nex-super-lig");
  const standings = selectCompetitionView("nex", "standings", { nex:{ data } }, "tr");
  assert.equal(standings.rows[1].isAltair, true);
  assert.equal(standings.rows[1].goalsFor, 6);
  assert.equal(standings.rows[1].goalsAgainst, 3);
});

test("eml archive reads the match centre snapshot", () => {
  const altairTeam = { id:"altair-esports", name:"ALTAIR eSports", shortName:"ALT" };
  const rival = { id:"rival-fc", name:"Rival FC", shortName:"RIV" };
  const matchCenter = {
    meta:{ status:"season-ended", lastSuccessfulAt:"2026-08-01T10:00:00.000Z" },
    standings:[
      { position:1, team:rival, played:15, won:12, drawn:2, lost:1, goalsFor:40, goalsAgainst:10, goalDifference:30, points:38 },
      { position:2, team:altairTeam, played:15, won:10, drawn:3, lost:2, goalsFor:35, goalsAgainst:15, goalDifference:20, points:33 },
    ],
    recentResults:[{ id:"eml-77", startsAt:"2026-07-30T19:00:00.000Z", homeTeam:rival, awayTeam:altairTeam, status:"finished", score:{ home:1, away:3 } }],
    upcomingFixtures:[],
    // The finished season: every match, as the desktop archive Fixtures panel lists them.
    seasonMatches:[
      { id:"eml-70", startsAt:"2026-07-02T19:00:00.000Z", homeTeam:altairTeam, awayTeam:rival, status:"finished", score:{ home:2, away:2 } },
      { id:"eml-77", startsAt:"2026-07-30T19:00:00.000Z", homeTeam:rival, awayTeam:altairTeam, status:"finished", score:{ home:1, away:3 } },
      { id:"eml-80", startsAt:"2026-08-06T19:00:00.000Z", homeTeam:altairTeam, awayTeam:rival, status:"postponed", score:null },
    ],
  };
  const standings = selectCompetitionView("eml-archive", "standings", { matchCenter:{ data:matchCenter } }, "tr");
  assert.equal(standings.status, "ready");
  assert.equal(standings.rows[1].isAltair, true);
  assert.equal(standings.rows[1].name, "ALTAIR eSports");
  assert.equal(standings.updatedAt, "2026-08-01T10:00:00.000Z");
  const results = selectCompetitionView("eml-archive", "results", { matchCenter:{ data:matchCenter } }, "en");
  assert.equal(results.matches[0].href, "/en/matches/match-eml-77");
  assert.equal(results.matches[0].outcome, "win");
  const fixtures = selectCompetitionView("eml-archive", "fixtures", { matchCenter:{ data:matchCenter } }, "tr");
  assert.deepEqual(fixtures.matches.map((match) => match.id), ["eml-70", "eml-77", "eml-80"], "the archive fixtures are the season matches, like desktop");
  assert.deepEqual(fixtures.matches[0].score, { home:2, away:2 });
  assert.equal(fixtures.matches[2].score, null);
  assert.equal(fixtures.matches[1].href, "/tr/maclar/match-eml-77");
  assert.equal(selectCompetitionView("eml-archive", "standings", { matchCenter:{ data:{ ...matchCenter, meta:{ status:"loading" } } } }, "tr").status, "loading");
  assert.equal(selectCompetitionView("eml-archive", "standings", { matchCenter:{ data:{ ...matchCenter, meta:{ status:"unavailable" } } } }, "tr").status, "unavailable");
  assert.equal(selectCompetitionView("eml-archive", "standings", { matchCenter:{ data:{ ...matchCenter, meta:{ status:"stale", lastSuccessfulAt:null } } } }, "tr").stale, true);
});

test("leaderboard keeps valid top three only", () => {
  const entries = [{ playerId:"A", score:900 }, { playerId:"", score:1 }, { playerId:"B", score:"x" }, { playerId:"C", score:500 }, { playerId:"D", score:400 }, { playerId:"E", score:300 }];
  assert.deepEqual(topEntries(entries).map((entry) => entry.playerId), ["A", "C", "D"]);
  assert.deepEqual(topEntries(null), []);
  assert.equal(topEntries(entries, 2).length, 2);
});

test("weekly leaders load the top three and never throw", async () => {
  const ok = (body) => async (url, init) => {
    assert.equal(url, "/api/penalty?period=week");
    assert.ok(init.signal);
    return { ok:true, json:async () => body };
  };
  const entries = [{ playerId:"A", score:9 }, { playerId:"B", score:8 }, { playerId:"C", score:7 }, { playerId:"D", score:6 }];
  const signal = new AbortController().signal;
  assert.deepEqual((await loadWeeklyLeaders(ok({ entries }), signal)).map((e) => e.playerId), ["A", "B", "C"]);
  assert.deepEqual(await loadWeeklyLeaders(async () => ({ ok:false, json:async () => ({ entries }) }), signal), []);
  assert.deepEqual(await loadWeeklyLeaders(async () => { throw new TypeError("offline"); }, signal), []);
  assert.deepEqual(await loadWeeklyLeaders(async () => ({ ok:true, json:async () => { throw new SyntaxError("bad json"); } }), signal), []);
  assert.deepEqual(await loadWeeklyLeaders(ok({}), signal), []);
  assert.deepEqual(await loadWeeklyLeaders(ok(null), signal), []);
});

test("Matches remembers the competition picked last, and a link can pick one before it opens", () => {
  assert.equal(getRememberedCompetition(), DEFAULT_COMPETITION);
  rememberCompetition("nex");
  assert.equal(getRememberedCompetition(), "nex");
  // An unknown id falls back to the first competition, as getCompetition does.
  rememberCompetition("no-such-league");
  assert.equal(getRememberedCompetition(), "vpg-elite");
  rememberCompetition(DEFAULT_COMPETITION);
});
