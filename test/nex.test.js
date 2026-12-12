import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {parseNex,parseStandings} from "../server/nex/parser.js";
import {createNexService} from "../server/nex/service.js";
import {createNexHandler} from "../api/nex.js";

const standings=await readFile(new URL("./fixtures/nex/standings.html",import.meta.url),"utf8");
const fixtures=await readFile(new URL("./fixtures/nex/fixtures.html",import.meta.url),"utf8");
const now=()=>Date.parse("2026-11-21T12:00:00Z");
const offline=async()=>{throw new Error("offline");};
import {parseTeamFeed, TEAM_FEED} from "../server/nex/teamFeed.js";

function feed(played=false) {
  const teams=["ALT","BTN","ANT"].map(tag=>({tag,name:tag}));
  const rows=teams.map((team,i)=>({team,rank:i+1,played:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,goalDifference:0,points:0}));
  const match={id:"abc",matchweek:1,kickoffAt:"2026-11-24T19:00:00Z",homeTeam:teams[1],awayTeam:teams[0],
    status:played?"COMPLETED":"SCHEDULED",score:played?{home:2,away:1}:null};
  return {data:{version:1,team:teams[0],generatedAt:new Date(now()+Number(played)*300000).toISOString(),
    competitions:[{league:{slug:"nex-super-lig"},season:{key:"2026",name:"FC 27"},standings:rows,
      fixtures:[match,{...match,id:"other",awayTeam:teams[2]}]}]}};
}
const fetchImpl=async (url,played=false)=>{
  assert.equal(url,TEAM_FEED);
  return {ok:true,text:async()=>JSON.stringify(feed(played))};
};

test("team API filters other clubs, respects final status and rejects invalid results",()=>{
  const payload=feed(true);
  const match=payload.data.competitions[0].fixtures[0];
  match.status="LIVE";
  const data=parseTeamFeed(payload);
  assert.equal(data.fixtures.length,1);
  assert.equal(data.fixtures[0].score,null);
  assert.equal(data.results.length,0);
  assert.equal(data.updatedAt,payload.data.generatedAt);
  match.status="COMPLETED";
  match.score=null;
  assert.throws(()=>parseTeamFeed(payload),/score/);
  payload.data.team.tag="OTHER";
  assert.throws(()=>parseTeamFeed(payload),/team feed/);
});

test("Nex public HTML preserves tied ranks, Turkish names, UTC times and scheduled scores",()=>{
  const data=parseNex(standings,fixtures);
  assert.equal(data.standings.length,16);
  assert.ok(data.standings.every(row=>row.position===1));
  assert.equal(data.fixtures.length,1);
  const match=data.fixtures.find(row=>row.homeTeam.slug==="ALT");
  assert.equal(match.awayTeam.name,"BETON UNİTED");
  assert.equal(match.startsAt,"2026-11-24T19:00:00.000Z");
  assert.equal(match.score,null);
  assert.equal(data.results.length,0);
  assert.ok(match.sourceUrl.startsWith("https://nexleagues.com/leagues/nex-super-lig/matches/"));
});

test("completed scores, including 0–0, move to results; live scores do not",()=>{
  const completed=fixtures.replaceAll("Planlandı","Tamamlandı").replaceAll(">VS</span>","><span>0</span> – <span>0</span></span>");
  const data=parseNex(standings,completed);
  assert.equal(data.fixtures.length,0);
  assert.equal(data.results.length,1);
  assert.deepEqual(data.results[0].score,{home:0,away:0});
  assert.equal(parseNex(standings,completed.replaceAll("Tamamlandı","Canlı")).results.length,0);
});

test("broken and partial source markup is rejected instead of publishing invented data",()=>{
  assert.throws(()=>parseStandings("<html>maintenance</html>"));
  assert.throws(()=>parseNex(standings,fixtures.replace("BETON UNİTED</span>","Unknown</span>")));
  assert.throws(()=>parseNex(standings,fixtures.replaceAll("Planlandı","Tamamlandı")));
  assert.throws(()=>parseNex(standings,fixtures.replace("2026-11-24T19:00:00.000Z","bad-date")));
});

test("service deduplicates requests, caches for five minutes and preserves timestamp on outage",async()=>{
  let requests=0, time=now(), fail=false;
  const load=createNexService({now:()=>time,fetchImpl:async url=>{requests++;if(fail)throw new Error();return fetchImpl(url);}});
  const [a,b]=await Promise.all([load(),load()]);
  assert.deepEqual(a,b);
  await load();
  assert.equal(requests,1);
  fail=true; time+=300001;
  const stale=await load();
  assert.equal(stale.status,"stale");
  assert.equal(stale.updatedAt,a.updatedAt);
  assert.deepEqual(stale.standings,a.standings);
});

test("cold outage returns unavailable, then refresh picks up a newly completed fixture",async()=>{
  let time=now(), healthy=false, played=false, requests=0;
  const load=createNexService({now:()=>time,fetchImpl:async url=>{
    requests++;
    if(!healthy) return offline();
    return fetchImpl(url,played);
  }});
  assert.equal((await load()).status,"unavailable");
  healthy=true;
  await load();
  assert.equal(requests,1);
  time+=60001;
  const first=await load();
  assert.equal(first.status,"fresh");
  assert.equal(first.fixtures.length,1);
  time+=300001;
  played=true;
  const next=await load();
  assert.equal(next.fixtures.length,0);
  assert.deepEqual(next.results[0].score,{home:2,away:1});
  assert.notEqual(next.updatedAt,first.updatedAt);
});

test("API rejects writes and returns 503 only when no data is available",async()=>{
  let status;
  const res={setHeader(){},status(value){status=value;return this;},json(value){return value;}};
  await createNexHandler(()=>{throw new Error("must not call");})({method:"POST"},res);
  assert.equal(status,405);
  await createNexHandler(async()=>({status:"unavailable"}))({method:"GET"},res);
  assert.equal(status,503);
  await createNexHandler(async()=>({status:"stale"}))({method:"GET"},res);
  assert.equal(status,200);
});

test("roster view calls only its Nex loader and rejects unknown views",async()=>{
  let status;
  const res={setHeader(){},status(value){status=value;return this;},json(value){return value;}};
  const roster={status:"fresh",players:[{name:"Test"}]};
  const handler=createNexHandler(()=>assert.fail("unexpected league request"),async()=>roster);
  assert.deepEqual(await handler({method:"GET",url:"/api/nex?view=roster"},res),roster);
  await handler({method:"GET",url:"/api/nex?view=other"},res);
  assert.equal(status,400);
});

test("a cold server uses the dated ALTAIR backup then recovers to fresh data",async()=>{
  let time=now(),healthy=false;
  const backup=JSON.parse(await readFile(new URL("../public/data/nex-super-lig.json",import.meta.url),"utf8"));
  assert.ok(backup.fixtures.concat(backup.results).every(m=>m.homeTeam.slug==="ALT" || m.awayTeam.slug==="ALT"));
  const load=createNexService({now:()=>time,fetchImpl:url=>healthy?fetchImpl(url):offline(),readBackup:async()=>backup});
  const stale=await load();
  assert.equal(stale.status,"stale");
  assert.equal(stale.updatedAt,backup.updatedAt);
  healthy=true; time+=60000;
  assert.equal((await load()).status,"fresh");
});
