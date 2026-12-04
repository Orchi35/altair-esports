import {useEffect,useRef,useState} from 'react';
import {ContentPage} from '../../components/layout/ContentPage.jsx';
import {getRoutePath} from '../../app/routes.js';
import {DATA,makeBuild,calculate,applySelection,attributeCost} from './engine.js';
import {GROUPS,encodeBuild,loadInitialBuild,attributeLabel} from './buildModel.js';
import {PlayStylesPanel,SpecializationsPanel,FacilitiesPanel,MasteryPanel} from './BuilderPanels.jsx';
import BodyControl from './BodyControl.jsx';
import {BuildLibrary} from './BuildLibrary.jsx';
import {saveSharedBuild,shortBuildUrl} from './shareClient.js';
import './builder.css';
import './builder-layout.css';
import './builder-refresh.css';
import './builder-sharing.css';
import './builder-atlas.css';

function initialBuild(){try{return loadInitialBuild(window.location.hash,window.localStorage);}catch{return {build:makeBuild(),source:'new'};}}

export default function BuilderPage({locale='tr',sharedBuild=null,sharedUrl=''}){
 const tr=locale==='tr';
 const [initial]=useState(()=>sharedBuild?{build:sharedBuild,source:'shared'}:initialBuild());
 const [build,setBuild]=useState(initial.build);
 const [status,setStatus]=useState(initial.source==='invalid'?(tr?'Paylaşım bağlantısı geçersiz. Yeni bir build açıldı.':'Invalid share link. A new build has been opened.'):initial.source==='shared'?(tr?'Paylaşılan build açıldı. Seçimleri değiştirerek kendi sürümünü oluşturabilirsin.':'Shared build loaded. Change the selections to create your own version.'):'');
 const [shareLink,setShareLink]=useState(sharedUrl);
 const [sharing,setSharing]=useState(false),[exporting,setExporting]=useState(false),[shareFailed,setShareFailed]=useState(false);
 const currentBuild=useRef(initial.build),shareLock=useRef(false),exportLock=useRef(false),archetypeList=useRef(null);
 const [inGame,setInGame]=useState(false);
 const [attributeGroup,setAttributeGroup]=useState('all');
 const [workspaceSection,setWorkspaceSection]=useState('attributes');
 const [overviewExpanded,setOverviewExpanded]=useState(false);
 const [bonuses,setBonuses]=useState({body:true,facilities:true,mastery:true});
 // On narrow screens the archetypes scroll sideways; keep the chosen one in view so the row
 // always shows what is selected (it used to sit off-screen to the right).
 useEffect(()=>{
  const list=archetypeList.current;
  const chosen=list?.querySelector('button[aria-pressed="true"]');
  if(!list||!chosen||list.scrollWidth<=list.clientWidth)return;
  list.scrollLeft=chosen.offsetLeft-list.offsetLeft-(list.clientWidth-chosen.offsetWidth)/2;
 },[build.archetypeId]);
 useEffect(()=>{if(!status)return;const timer=setTimeout(()=>setStatus(''),6500);return()=>clearTimeout(timer);},[status]);
 const result=calculate(build,inGame?bonuses:{body:false,facilities:false,mastery:false});
 const archetype=result.archetype;
 function commit(candidate){
  const check=calculate(candidate);
  if(check.errors.length){setStatus(`${tr?'Seçim uygulanamadı':'Selection could not be applied'}: ${check.errors.join(' · ')}`);return false;}
  currentBuild.current=candidate;setBuild(candidate);setStatus('');setShareLink('');setShareFailed(false);return true;
 }
 function update(key,value){commit(key==='masteryMode'?{...build,mastery:value,masteryCustom:false}:{...build,[key]:value});}
 function select(kind,id){try{commit(applySelection(build,kind,id));}catch(error){setStatus(error.message);}}
 function setAttribute(key,value){
  if(value==='')return;
  const target=Math.max(archetype.defaultAttributes[key],Math.min(archetype.maxAttributes[key],Math.round(Number(value))));
  if(!Number.isFinite(target))return;
  const candidate={...build,attributes:{...build.attributes,[key]:target}};
  if(calculate(candidate).remainingAP<0&&target>build.attributes[key]){
   let affordable=build.attributes[key];
   for(let n=affordable+1;n<=target;n++){if(calculate({...candidate,attributes:{...candidate.attributes,[key]:n}}).remainingAP<0)break;affordable=n;}
   commit({...candidate,attributes:{...candidate.attributes,[key]:affordable}});
   setStatus(tr?'Kalan AP ile ulaşılabilen en yüksek değer uygulandı.':'Applied the highest value affordable with the remaining AP.');
  }else commit(candidate);
 }
 function changeArchetype(id){
  if(id===build.archetypeId)return;
  const next={...makeBuild(id),level:build.level,name:build.name,notes:build.notes};
  commit(next);setAttributeGroup('all');
 }
 function reset(){commit({...makeBuild(build.archetypeId),level:build.level,name:build.name,notes:build.notes});}
 function resetAttributes(){commit({...build,attributes:{...archetype.defaultAttributes},playstyles:[],specialization:null});}
 async function copyLink(link){
  setShareLink(link);
  try{await navigator.clipboard.writeText(link);setStatus(tr?'Paylaşım bağlantısı kopyalandı.':'Share link copied.');}
  catch{setStatus(tr?'Bağlantıyı aşağıdan seçip kopyalayabilirsin.':'Select and copy the link below.');}
 }
 async function share(){
  if(shareLock.current)return;
  shareLock.current=true;setSharing(true);setShareFailed(false);
  const snapshot=build;
  try{
   const link=shareLink&&!shareLink.includes('#build=')?shareLink:shortBuildUrl(await saveSharedBuild(snapshot));
   if(currentBuild.current!==snapshot){setStatus(tr?'Build değişti. Güncel seçimlerin için yeniden paylaş.':'Build changed. Share again for your latest selections.');return;}
   await copyLink(link);
  }catch{setShareFailed(true);setStatus(tr?'Kısa bağlantı oluşturulamadı. Tekrar deneyebilir veya klasik bağlantıyı kullanabilirsin.':'Short link could not be created. Retry or use a classic link.');}
  finally{shareLock.current=false;setSharing(false);}
 }
 async function downloadCard(){
  if(exportLock.current)return;
  exportLock.current=true;setExporting(true);
  try{
   const {renderBuildCard}=await import('./buildCard.js');
   const {blob,filename}=await renderBuildCard(build,{locale,shareUrl:shareLink});
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
   setStatus(tr?'Build kartı PNG olarak hazırlandı.':'Build card prepared as a PNG.');
  }catch{setStatus(tr?'Görsel hazırlanamadı. Tekrar dene.':'Image could not be prepared. Please retry.');}
  finally{exportLock.current=false;setExporting(false);}
 }
 const labels={body:tr?'Boy / kilo':'Height / weight',facilities:tr?'Tesisler':'Facilities',mastery:'Mastery'};
 const groups=GROUPS.map(([id,t,e,keys])=>[id,t,e,keys.filter(key=>Number.isFinite(archetype.defaultAttributes[key]))]).filter(row=>row[3].length);
 const activePerks=Number(DATA.levelPerks[build.level-1]||0);
 return <ContentPage className="builder-page" breadcrumbLabel="FC27 Builder" breadcrumbs={[{label:tr?'Ana Sayfa':'Home',href:getRoutePath('home',locale)},{label:'FC27 Builder'}]} eyebrow="ALTAIR LAB / CLUBS" title="FC27 Pro Clubs Builder" intro={tr?'Arketipini seç, AP’ni dağıt ve oyuncunu oluştur. Build’ini üyelik gerektirmeden bağlantıyla paylaş.':'Choose your archetype, allocate AP and build your player. Share your build with a link, without an account.'}>
 <div className="builder-workspace">
  <div className="builder-toolbar"><label>{tr?'Build adı':'Build name'}<input maxLength="80" value={build.name} onChange={e=>update('name',e.target.value)} placeholder={tr?'Örn. Çevik bitirici':'e.g. Agile finisher'}/></label><div><button onClick={reset}>{tr?'Sıfırla':'Reset'}</button><BuildLibrary build={build} onLoad={commit} tr={tr}/></div></div>
  <p className="builder-status" role="status" aria-live="polite">{status}</p>
  {shareLink&&<div className="builder-share"><label htmlFor="builder-share-link">{tr?'Paylaşım bağlantısı':'Share link'}</label><div><input id="builder-share-link" readOnly value={shareLink} onFocus={e=>e.target.select()}/><button onClick={()=>copyLink(shareLink)}>{tr?'Kopyala':'Copy'}</button></div><small>{tr?'Bağlantı bu seçimleri saklar. Bağlantıya sahip herkes build’i ve notlarını görebilir.':'This link preserves these selections. Anyone with the link can view the build and its notes.'}</small></div>}
  {shareFailed&&<button className="builder-share-fallback" onClick={()=>copyLink(`${window.location.origin}${getRoutePath('builder',locale)}#build=${encodeBuild(build)}`)}>{tr?'Klasik bağlantıyı kullan':'Use a classic link'}</button>}
  <section className="builder-archetypes" aria-label={tr?'Arketip seçimi':'Archetype selection'}><div className="builder-panel-title"><h2>{tr?'Arketip':'Archetype'}</h2><span className="builder-help">{tr?'Arketip değişimi özellik dağılımını sıfırlar.':'Changing archetype resets attribute allocation.'}</span></div><div className="builder-archetype-list" ref={archetypeList}>{DATA.archetypes.map(a=><button key={a.id} aria-pressed={a.id===build.archetypeId} onClick={()=>changeArchetype(a.id)}><img src={a.image} width="64" height="76" alt=""/><span>{a.name}</span></button>)}</div></section>
  <div className="builder-ap-bar"><span>{archetype.name} <small>Lv. {build.level}</small></span><div><span>{tr?'Harcanan':'Spent'} <strong>{result.spentAP}</strong></span><span>{tr?'Toplam':'Total'} <strong>{result.totalAP}</strong></span><span className="builder-ap-remaining">{tr?'Kalan AP':'Remaining AP'} <strong>{result.remainingAP}</strong></span></div>{/* The finishing actions live with the AP total, so they are in reach wherever the build is being edited (the dock is sticky, and at the bottom of the screen on phones). */}<div className="builder-ap-actions"><button className="builder-export" disabled={exporting} onClick={downloadCard}>{exporting?(tr?'Kart hazırlanıyor…':'Preparing card…'):(tr?'Kartı indir ↓':'Download card ↓')}</button><button className="builder-primary" disabled={sharing} onClick={share}>{sharing?(tr?'Bağlantı hazırlanıyor…':'Preparing link…'):(tr?'Bağlantıyla paylaş ↗':'Share link ↗')}</button></div><div className="builder-ap-progress" aria-hidden="true"><span style={{width:`${Math.min(100,result.spentAP/Math.max(1,result.totalAP)*100)}%`}}/></div></div>
  <div className="builder-layout">
   <button className="builder-overview-toggle" aria-expanded={overviewExpanded} aria-controls="builder-player-overview" onClick={()=>setOverviewExpanded(!overviewExpanded)}><span>{tr?'Oyuncu özeti ve fiziksel yapı':'Player overview and body'}<small>{archetype.name} · Lv. {build.level}</small></span><span aria-hidden="true">{overviewExpanded?'−':'+'}</span></button>
   <aside id="builder-player-overview" className={`builder-sidebar${overviewExpanded?' is-expanded':''}`}>
    <section className="builder-player-card" aria-label={tr?'Oyuncu özeti':'Player overview'}><div className="builder-card-top"><span>ALTAIR <small>CLUBS / 27</small></span><img src={archetype.image} alt="" width="64" height="64"/></div><div className="builder-player-portrait"><img src="/builder/player-silhouette-v2.png" alt={tr?"Anonim oyuncu silüeti":"Anonymous player silhouette"} width="1254" height="1254"/></div><h2>{archetype.name}</h2><div className="builder-card-stats">{(archetype.position==='GK'?[['DIV','gkDiving'],['HAN','gkHandling'],['KIC','gkKicking'],['REF','gkReflexes'],['SPD','sprintSpeed'],['POS','gkPositioning']]:[['PAC','pace'],['SHO','shooting'],['PAS','passing'],['DRI','dribbling'],['DEF','defending'],['PHY','physical']]).map(([label,key])=><span key={key}><strong>{Math.round(result.categoryRatings[key]??result.finalAttributes[key]??0)}</strong>{label}</span>)}</div></section>
    <section className="builder-panel builder-level-panel"><label className="builder-range">{tr?'Oyuncu seviyesi':'Player level'}<output>{build.level}</output><input aria-label={tr?'Oyuncu seviyesi':'Player level'} type="range" min="1" max="55" value={build.level} onChange={e=>update('level',Number(e.target.value))}/></label><div className="builder-metric"><span>{tr?'Toplam AP':'Total AP'}</span><strong>{result.totalAP}</strong></div><div className="builder-metric"><span>{tr?'Kalan AP':'Remaining AP'}</span><strong>{result.remainingAP}</strong></div><div className="builder-metric"><span>{tr?'Gereken XP':'Required XP'}</span><strong>{Number(DATA.levelXP[build.level-1]||0).toLocaleString(locale)}</strong></div></section>
    <BodyControl build={build} archetype={archetype} tr={tr} onChange={values=>commit({...build,...values})}/>
    <section className="builder-panel"><h2>{tr?'Arketip yetenekleri':'Archetype perks'}</h2><div className="builder-perks">{[archetype.perk_1,archetype.perk_2].map((id,i)=><div key={id} className={i<activePerks?'active':''}><span>{i<activePerks?'●':'○'}</span><strong>{DATA.perks.find(p=>p.id===id)?.name||'—'}</strong><small>{i<activePerks?(tr?'Etkin':'Active'):(tr?'Kilitli':'Locked')}</small></div>)}</div></section>

   </aside>
   <div className="builder-main">
    <nav className="builder-workspace-nav" aria-label={tr?'Build düzenleme alanları':'Build editing sections'}>{[
     ['attributes','01',tr?'Özellikler':'Attributes',tr?'AP dağılımı ve değerler':'AP allocation and stats'],
     ['styles','02',tr?'Oyun stilleri':'Play styles',tr?'Beceriler ve uzmanlaşma':'Skills and specialization'],
     ['facilities','03',tr?'Tesisler':'Facilities',tr?'Kulüp bütçesi ve bonuslar':'Club budget and bonuses']
    ].map(([id,number,title,description])=><button key={id} aria-pressed={workspaceSection===id} aria-controls="builder-active-workspace" onClick={()=>setWorkspaceSection(id)}><span aria-hidden="true">{number}</span><div><strong>{title}</strong><small>{description}</small></div></button>)}</nav>
    <div id="builder-active-workspace" className="builder-active-workspace">
    {workspaceSection==='styles'&&<div className="builder-style-workspace">
    <PlayStylesPanel build={build} result={result} select={select} update={update} commit={commit} tr={tr}/>
    <div className="builder-two"><section className="builder-panel"><h2>{tr?'Teknik beceriler':'Technical skills'}</h2>{[['skillMoves',tr?'Beceri hareketleri':'Skill moves','skill_move','skill_max'],['weakFoot',tr?'Zayıf ayak':'Weak foot','weak_foot','weak_max']].map(([key,label,min,max])=><div className="builder-stars" key={key}><span>{label}<small>{build[key]} / {archetype[max]}</small></span><div>{[1,2,3,4,5].map(n=><button key={n} disabled={n<archetype[min]||n>archetype[max]} className={n<=build[key]?'selected':''} aria-label={`${label}: ${n}`} aria-pressed={n===build[key]} onClick={()=>update(key,n)}>★</button>)}</div></div>)}</section><SpecializationsPanel build={build} result={result} select={select} update={update} tr={tr}/></div>
    <MasteryPanel build={build} result={result} update={update} tr={tr}/>
    </div>}
    {workspaceSection==='facilities'&&<div className="builder-facilities-workspace"><FacilitiesPanel build={build} result={result} update={update} commit={commit} tr={tr}/></div>}
    {workspaceSection==='attributes'&&(
    <section className="builder-panel builder-attributes"><div className="builder-panel-title"><h2>{tr?'Oyuncu özellikleri':'Player attributes'}</h2><div className="builder-unit"><button onClick={resetAttributes}>{tr?'Özellikleri sıfırla':'Reset attributes'}</button><button aria-pressed={!inGame} onClick={()=>setInGame(false)}>{tr?'Temel değerler':'Base stats'}</button><button aria-pressed={inGame} onClick={()=>setInGame(true)}>{tr?'Oyun içi değerler':'In-game stats'}</button></div></div>{inGame&&<div className="builder-bonus-toggles">{Object.keys(bonuses).map(key=><label className="builder-check" key={key}><input type="checkbox" checked={bonuses[key]} disabled={!inGame} onChange={e=>setBonuses({...bonuses,[key]:e.target.checked})}/>{labels[key]}</label>)}</div>}<p className="builder-help">{tr?'Kaydırıcılar temel özelliklere AP dağıtır. Oyun içi görünümde etkin bonuslar ayrıca gösterilir.':'Sliders allocate AP to base attributes. In-game view also displays enabled bonuses.'}</p><div className="builder-attribute-nav" aria-label={tr?'Özellik kategorileri':'Attribute categories'}><button aria-pressed={attributeGroup==='all'} onClick={()=>setAttributeGroup('all')}>{tr?'Tümü':'All'}</button>{groups.map(([id,t,e])=><button key={id} aria-pressed={attributeGroup===id} onClick={()=>setAttributeGroup(id)}>{tr?t:e}</button>)}</div><div className="builder-attribute-groups">{[...groups].sort((a,b)=>archetype.position==='GK'?(a[0]==='goalkeeper'?-1:b[0]==='goalkeeper'?1:0):0).filter(([id])=>attributeGroup==='all'||attributeGroup===id).map(([category,turkish,english,keys])=><section className="builder-attribute-group" data-category={category} key={category}><h3>{tr?turkish:english}<small>{Math.round(result.categoryRatings[category]||0)}</small></h3>{keys.map(key=>{const bonus=result.finalAttributes[key]-build.attributes[key];const atMax=build.attributes[key]>=archetype.maxAttributes[key];const nextCost=atMax?0:attributeCost(build.archetypeId,key,build.attributes[key],build.attributes[key]+1);const spentCost=attributeCost(build.archetypeId,key,archetype.defaultAttributes[key],build.attributes[key]);const insufficient=!atMax&&result.remainingAP<nextCost;const keyAttribute=archetype.keyAttributes.includes(DATA.attributes.find(a=>a.key===key)?.id);return <div className="builder-attribute" key={key}><label htmlFor={`builder-${key}`}>{attributeLabel(key,tr)}{keyAttribute&&<span className="builder-key-attribute" title={tr?'Arketip ana özelliği':'Archetype key attribute'}> ◆</span>}</label><div className="builder-stat-value"><button className="builder-step" aria-label={`${attributeLabel(key,tr)} −1`} disabled={build.attributes[key]<=archetype.defaultAttributes[key]} onClick={()=>setAttribute(key,build.attributes[key]-1)}>−</button><input id={`builder-${key}`} aria-describedby={`builder-cost-${key}`} type="number" min={archetype.defaultAttributes[key]} max={archetype.maxAttributes[key]} value={build.attributes[key]} onChange={e=>setAttribute(key,e.target.value)}/><button className="builder-step" aria-label={`${attributeLabel(key,tr)} +1`} aria-describedby={`builder-cost-${key}`} disabled={atMax||insufficient} onClick={()=>setAttribute(key,build.attributes[key]+1)}>+</button>{inGame&&<span className={bonus<0?'negative':bonus>0?'positive':''}>{result.finalAttributes[key]} <small>{bonus>0?`+${bonus}`:bonus<0?bonus:'—'}</small></span>}</div><div id={`builder-cost-${key}`} className={`builder-attribute-cost${insufficient?' is-unaffordable':''}`}><span className="builder-next-cost">{atMax?(tr?'Maksimum değer':'Maximum rating'):`+1: ${nextCost} AP`}</span><span>{tr?'Harcanan':'Spent'}: {spentCost} AP</span>{insufficient&&<span className="builder-cost-warning">{tr?'Yetersiz AP':'Not enough AP'}</span>}</div><input aria-describedby={`builder-cost-${key}`} style={{'--stat-fill':`${(build.attributes[key]-archetype.defaultAttributes[key])/(archetype.maxAttributes[key]-archetype.defaultAttributes[key])*100}%`}} aria-label={`${attributeLabel(key,tr)} AP`} type="range" min={archetype.defaultAttributes[key]} max={archetype.maxAttributes[key]} value={build.attributes[key]} onChange={e=>setAttribute(key,e.target.value)}/><div className="builder-stat-scale"><span>{archetype.defaultAttributes[key]}</span><span>{archetype.maxAttributes[key]}</span></div></div>;})}{category==='pace'&&<div className="builder-accelerate-info" role="status"><span>{tr?'AcceleRATE Koşu Türü':'AcceleRATE Type'}</span><strong>{result.accelerate}</strong></div>}</section>)}</div></section>
    )}
    </div>
    <details className="builder-panel builder-notes"><summary>{tr?'Build notları':'Build notes'}</summary><textarea aria-label={tr?'Build notları':'Build notes'} rows="3" maxLength="1000" value={build.notes} onChange={e=>update('notes',e.target.value)}/></details>
   </div>
  </div>
 </div>
 </ContentPage>;
}

