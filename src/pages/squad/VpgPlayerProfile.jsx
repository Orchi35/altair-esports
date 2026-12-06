import {useEffect,useState} from "react";
import {ContentPage,ContentState} from "../../components/layout/ContentPage.jsx";
import {getRoutePath} from "../../app/routes.js";
import {LeaguePlayerImage} from "../../features/squad/LeaguePlayerImage.jsx";
import {getLeaguePlayerImage} from "../../features/squad/leaguePlayerImages.js";
import {getPositionName} from "../../features/squad/leagueRosterModel.js";
import {useVpgData} from "../../hooks/useVpgData.js";
import {useVpgCupData} from "../../hooks/useVpgCupData.js";
import NexPlayerPerformance from "./NexPlayerPerformance.jsx";
import {getAltairOutcome,OUTCOME_LABELS,OUTCOME_SHORT} from "../../features/match-center/matchOutcome.js";
import "../../features/match-center/vpg-competition.css";
import "./vpg-player-profile.css";

// The newest matches come first; the rest of the season opens on request (like an artist's
// "popular" list that shows five and expands), so the page does not end in a 40-row wall.
const MATCHES_SHOWN=10;
const SUBDIVISIONS={"GB-ENG":["İngiltere","England"],"GB-SCT":["İskoçya","Scotland"],"GB-WLS":["Galler","Wales"],"GB-NIR":["Kuzey İrlanda","Northern Ireland"]};
function countryName(code,locale){
  if(!code)return null;
  const key=String(code).toUpperCase();
  if(SUBDIVISIONS[key])return SUBDIVISIONS[key][locale==="tr"?0:1];
  try{return new Intl.DisplayNames([locale],{type:"region"}).of(key.split("-")[0]) || code;}catch{return code;}
}
// A player usually has the same name on every platform. Accounts that share a name are listed
// once with their platforms, so the facts don't repeat the same handle three times.
function groupAccounts(accounts,tr){
  const platforms=[["PlayStation",accounts?.playstation],["Xbox",accounts?.xbox],["EA",accounts?.ea]].filter(([,value])=>value);
  const byName=new Map();
  platforms.forEach(([platform,value])=>byName.set(value,[...(byName.get(value)||[]),platform]));
  return [...byName].map(([value,names])=>[names.length===1 && names[0]==="EA" ? (tr?"EA hesabı":"EA account") : `${names.join(", ")}${tr?" hesabı":" account"}`,value]);
}
export default function VpgPlayerProfile({id,locale,copy}){
  const tr=locale==="tr";
  const [data,setData]=useState(null);
  const [error,setError]=useState(null);
  const [revision,setRevision]=useState(0);
  const [allMatches,setAllMatches]=useState(false);
  const [league,setLeague]=useState(()=>typeof window!=="undefined" && window.location.hash==="#nex"?"nex":"vpg");
  useEffect(()=>{
    const update=()=>setLeague(window.location.hash==="#nex"?"nex":"vpg");
    window.addEventListener("hashchange",update);
    return()=>window.removeEventListener("hashchange",update);
  },[]);
  function changeLeague(value){setLeague(value);window.history.replaceState(window.history.state,"",`#${value}`);}
  const {data:competition}=useVpgData();
  const {data:cup}=useVpgCupData();
  useEffect(()=>{
    let active=true,pending=false,lastAttempt=0,controller;
    async function load(){
      if(pending)return;
      pending=true;lastAttempt=Date.now();controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),20000);
      try{
        const response=await fetch(`/api/vpg-player?id=${id}`,{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error(response.status===404 ? "not-found" : "unavailable");
        const result=await response.json();
        if(!result.player)throw new Error("unavailable");
        if(active){setData(result);setError(null);}
      }catch(cause){if(active)setError(cause.message);}
      finally{clearTimeout(timeout);pending=false;}
    }
    const refresh=()=>{if(document.visibilityState==="visible" && Date.now()-lastAttempt>=60000)load();};
    load();const timer=setInterval(refresh,300000);window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
    return()=>{active=false;controller?.abort();clearInterval(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
  },[id,revision]);
  const player=data?.player;
  const matches=player?.matches || [];
  const known=new Map([...(competition?.results || []),...(cup?.results || [])].map(match=>[match.id,match]));
  const rows=[...matches].sort((a,b)=>Date.parse(known.get(b.id)?.startsAt || "1970-01-01")-Date.parse(known.get(a.id)?.startsAt || "1970-01-01") || b.id-a.id);
  // The first four are the headline figures; the rest form the quieter ledger beneath them.
  const metrics=player ? [[tr?"Maç":"Appearances",player.apps],[tr?"Gol":"Goals",player.goals],[tr?"Asist":"Assists",player.assists],[tr?"Ortalama maç puanı":"Average rating",player.averageRating],[tr?"Şut":"Shots",player.totals.shots],[tr?"Pas":"Passes",player.totals.passes_made],[tr?"Müdahale":"Tackles",player.totals.tackles_made],[tr?"Kurtarış":"Saves",player.totals.saves],[tr?"Gol yenmeyen maç":"Clean sheets",player.totals.clean_sheet],[tr?"Sarı kart":"Yellow cards",player.totals.yellow_card],[tr?"Kırmızı kart":"Red cards",player.totals.red_card]] : [];
  const positionName=getPositionName(player?.position,locale);
  const facts=player ? [
    [tr?"Ülke / bölge":"Country / region",countryName(player.nationality,locale)],
    [tr?"VPG’ye katılım":"Joined VPG",player.joinedAt ? new Intl.DateTimeFormat(tr?"tr-TR":"en-GB",{dateStyle:"medium",timeZone:"Europe/Istanbul"}).format(new Date(player.joinedAt)) : null],
    ...groupAccounts(player.accounts,tr),
  ].filter(([,value])=>value) : [];
  const shownRows=allMatches ? rows : rows.slice(0,MATCHES_SHOWN);
  const dateLabel=value=>value ? new Intl.DateTimeFormat(tr?"tr-TR":"en-GB",{day:"numeric",month:"short",timeZone:"Europe/Istanbul"}).format(new Date(value)) : null;
  const columns=tr?["Karşılaşma","Sonuç","Puan","Gol","Asist","Şut","Pas","Kurtarış","Mevki"]:["Match","Result","Rating","Goals","Assists","Shots","Passes","Saves","Position"];
  const breadcrumbs=[{label:copy.pages.common.home,href:getRoutePath("home",locale)},{label:copy.pages.common.squad,href:getRoutePath("squad",locale)},{label:player?.name || (tr?"Oyuncu Profili":"Player Profile")}];
  return <ContentPage className="vpg-player-profile" breadcrumbs={breadcrumbs} breadcrumbLabel={copy.pages.common.squad} eyebrow={tr?"Oyuncu profili":"Player profile"} title={player?.name || (tr?"Oyuncu Profili":"Player Profile")}>
    {!player && !error && <ContentState>{copy.pages.common.loading}</ContentState>}
    {error && <ContentState action={<button onClick={()=>setRevision(value=>value+1)}>{copy.pages.common.retry}</button>}>{error==="not-found" ? (tr?"Oyuncu güncel VPG kadrosunda bulunamadı.":"Player not found in the current VPG squad.") : player ? (tr?"Son alınan profil gösteriliyor.":"Showing the last available profile.") : copy.pages.common.unavailable}</ContentState>}
    {player && <>
      {data.status==="stale" && <p role="status">{tr?"Son doğrulanmış profil bilgileri gösteriliyor.":"Showing last verified profile details."}</p>}
      <section className="vpg-profile-identity">
        <div className="vpg-profile-art">{getLeaguePlayerImage("vpg",player.id) ? <LeaguePlayerImage league="vpg" player={player} sizes="(max-width: 680px) 90vw, 420px"/> : <div className="vpg-profile-monogram" aria-hidden="true">{player.name.slice(0,2).toUpperCase()}<span>ALTAIR eSports</span></div>}</div>
        <div className="vpg-profile-info">
          {player.position && <p className="vpg-profile-role"><abbr title={positionName || undefined}>{player.position}</abbr>{positionName && <span>{positionName}</span>}</p>}
          {player.fullName && player.fullName!==player.name && <h2>{player.fullName}</h2>}
          {/[\p{L}\p{N}]/u.test(player.bio || "") && <p className="vpg-profile-bio">{player.bio}</p>}
          {facts.length>0 && <dl className="vpg-profile-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        </div>
      </section>
      <div className="player-league-switch" role="group" aria-label={tr?"Maç ve istatistik ligi":"League for matches and statistics"}>
        <button type="button" aria-pressed={league==="vpg"} onClick={()=>changeLeague("vpg")}><strong>VPG</strong><span>Virtual Pro Gaming</span></button>
        <button type="button" aria-pressed={league==="nex"} onClick={()=>changeLeague("nex")}><strong>Nex League</strong><span>Nex Süper Lig</span></button>
      </div>
      {league==="nex"?<NexPlayerPerformance key={id} id={id} locale={locale}/>:<div className="player-league-panel motion-swap">
      <section className="vpg-profile-section">
        <div className="vpg-profile-section-head"><h2><span className="player-league-tag">VPG</span>{tr?"Sezon performansı":"Season performance"}</h2><p>{tr?`Sezon ${data.season}, ALTAIR formasıyla tüm VPG organizasyonları`:`Season ${data.season}, every VPG competition with ALTAIR`}</p></div>
        {data.partial && <p role="status">{tr?"Bazı profil bilgilerine şu anda ulaşılamıyor.":"Some profile information is currently unavailable."}</p>}
        <dl className="vpg-profile-metrics">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
      </section>
      <section className="vpg-profile-section">
        <div className="vpg-profile-section-head"><h2><span className="player-league-tag">VPG</span>{tr?"Maç maç performans":"Match by match"}</h2>{rows.length>0 && <p>{tr?`${rows.length} maç, en yenisi üstte`:`${rows.length} matches, latest first`}</p>}</div>
        {rows.length ? <>
          <div className="vpg-table-scroll vpg-match-log" tabIndex="0" role="region" aria-label={tr?"Oyuncunun maç istatistikleri":"Player match statistics"}>
            <table className="vpg-table"><caption className="sr-only">{player.name}</caption>
              <thead><tr>{columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{shownRows.map(row=>{
                const match=known.get(row.id);
                const outcome=match ? getAltairOutcome(match) : null;
                const key=tr?"TR":"EN";
                return <tr key={row.id} data-outcome={outcome || undefined}>
                  <th scope="row">
                    {match ? <a href={getRoutePath("match-detail",locale,`match-vpg-${row.id}`)}>{match.homeTeam.name} <b>{match.score ? `${match.score.home}–${match.score.away}` : "–"}</b> {match.awayTeam.name}</a> : `${tr?"VPG karşılaşması":"VPG match"} #${row.id}`}
                    {match && <time dateTime={match.startsAt}>{dateLabel(match.startsAt)}</time>}
                  </th>
                  <td data-label={columns[1]} className="vpg-log-outcome">{outcome ? <abbr className={`mc-outcome mc-outcome--${outcome}`} title={OUTCOME_LABELS[key][outcome]}>{OUTCOME_SHORT[key][outcome]}</abbr> : "—"}</td>
                  {/* VPG reports a rating of 0 when none was given: show it as missing, not as a score.
                      Zero counts stay readable but step back, so the few real numbers stand out. */}
                  {["match_rating","goals","assists","shots","passes_made","saves"].map((field,index)=>{
                    const rating=field==="match_rating";
                    const value=rating && Number(row[field])===0 ? null : row[field];
                    const zero=!rating && Number(value)===0;
                    return <td key={field} data-label={columns[index+2]} className={[rating?"vpg-log-rating":"",zero?"is-zero":""].filter(Boolean).join(" ") || undefined}>{value ?? "—"}</td>;
                  })}
                  <td data-label={columns[8]}>{row.position || "—"}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          {rows.length>MATCHES_SHOWN && <button type="button" className="vpg-log-more" aria-expanded={allMatches} onClick={()=>setAllMatches(value=>!value)}>{allMatches ? (tr?"Son 10 maçı göster":"Show the last 10 matches") : (tr?`Tüm sezonu göster (${rows.length} maç)`:`Show the whole season (${rows.length} matches)`)}</button>}
        </> : <ContentState>{tr?"Maç performansı henüz mevcut değil.":"Match performance is not yet available."}</ContentState>}
      </section>
      </div>}
    </>}
    <div className="content-actions"><a href={getRoutePath("squad",locale)}>{tr?"← Kadroya dön":"← Back to squad"}</a></div>
  </ContentPage>;
}
