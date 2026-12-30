'use client'
import PriceTrend from './PriceTrend'
import FlightMap from './FlightMap'
import english from './en.json'
import Theme from './Theme'
import {months} from './period'
import {useEffect,useState,useRef} from 'react'
import {SlidersHorizontal,Search,Plane,RefreshCw,Bookmark,Bell,ChevronDown,ArrowRight,ArrowLeftRight,X,Clock3,CalendarDays,Luggage,ArrowUpDown,ArrowUp,ArrowDown,Users,Ticket} from 'lucide-react'
import {luggage} from './bags'
// Same batch count as the server source registry.
import sources from './sources.json'
import {validFare} from './api/price.mjs'
const checkCount=sources.length
import seed from './seed.json'
type Fare=typeof seed[number]&{outTimes?:string[],backTimes?:string[],seats?:number,checked?:string,location?:[string,number,number]}
type Status={src:number,state:string,hints:string[],time:string}



const id=(x:Fare)=>[x.o,x.c,x.d,x.r,x.air].join('_')

const nights=(x:Fare)=>x.r?(Date.parse(x.r)-Date.parse(x.d))/86400000:0
function buy(x:Fare,n:number){
 if(x.air==='Ryanair')return 'https://www.ryanair.com/gb/en/trip/flights/select?'+new URLSearchParams({adults:String(n),teens:'0',children:'0',infants:'0',dateOut:x.d,dateIn:x.r||'',isConnectedFlight:'false',isReturn:String(!!x.r),originIata:x.o,destinationIata:x.c,discount:'0',promoCode:''})
 return 'https://www.kayak.com/flights/'+x.o+'-'+x.c+'/'+x.d+(x.r?'/'+x.r:'')+'/'+n+'adults?sort=price_a&currency=EUR'
}
function FlightTimes({fare,en,api}:{fare:Fare,en:boolean,api:string}){
 const [live,setLive]=useState<Record<string,string[]>>({})
 const legs:[string,string,string,string[]|undefined][]=[[fare.o,fare.c,fare.d,fare.outTimes]]
 if(fare.r)legs.push([fare.c,fare.o,fare.r,fare.backTimes])
 useEffect(()=>{
  if(fare.air!=='Ryanair')return
  const controller=new AbortController()
  for(const [o,c,d] of legs){
   fetch(api+'?'+new URLSearchParams({schedule:'1',o,c,d}),{signal:controller.signal})
    .then(res=>res.ok?res.json():[]).then(times=>setLive(old=>({...old,[d]:Array.isArray(times)?times:[]})))
    .catch(()=>{if(!controller.signal.aborted)setLive(old=>({...old,[d]:[]}))})
  }
  return ()=>controller.abort()
 },[fare,api])
 return <section className="flightTimes" aria-live="polite">
 <strong><Clock3 size={16}/>{en?'Departure → arrival · local times':'Väljumine → saabumine · kohalik aeg'}</strong>
 {legs.map(([o,c,d,snapshot])=>{
 const times=live[d]?.length?live[d]:snapshot
 return <article key={d}><span>{o} → {c}</span><b>{times?.length?times.map(line=><span key={line}>{line}</span>):fare.air==='Ryanair'&&!live[d]?(en?'Checking…':'Kontrollin…'):(en?'Check with seller':'Kontrolli müüjalt')}</b></article>
 })}
 <small>{en?'Direct flights only. Confirm the time for this fare with the seller.':'Ainult otselennud. Kontrolli müüjalt, millisele väljumisele hind kehtib.'}</small>
 {fare.air==='airBaltic'&&<a href="https://www.airbaltic.com/en/fly-airbaltic/timetable" target="_blank" rel="noreferrer">{en?'airBaltic timetable':'airBalticu lennuplaan'} ↗</a>}
 </section>
}
export default function Page(){
 const [en,language]=useState(false)
 const locale=en?'en-GB':'et-EE'
 const translations:Record<string,string>=english
 const t=(key:string)=>en?(translations[key]??key):key
 const full=(d:string)=>en?new Date(d).toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):d.split('-').reverse().join('.')
 const date=(d:string)=>new Date(d).toLocaleDateString(locale,{day:'numeric',month:'short',timeZone:'UTC'})
 const time=(s:string)=>new Date(s).toLocaleString(locale,{timeZone:'Europe/Tallinn',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})
 const money=new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'})
 const cash=(p:number)=>money.format(p)
 useEffect(()=>{try{language(localStorage.getItem('lennuleid-lang')==='en')}catch{}},[])
 useEffect(()=>{
 document.documentElement.lang=en?'en':'et'
 document.title=en?'FlyTreasure · Tallinn, Riga and Tartu':'FlyTreasure · Tallinn, Riia ja Tartu'
 },[en])
 function switchLanguage(){language(!en);try{localStorage.setItem('lennuleid-lang',en?'et':'en')}catch{}}

 const [data,set]=useState<{offers?:(Fare & {dates:{d:string,r:string}[]})[],rows:Fare[],status:Status[],today:string,last:string}>({rows:[],status:[],today:'',last:''}),[tab,T]=useState(0),[origin,O]=useState(''),[trip,D]=useState(''),[sort,S]=useState('price'),[n,N]=useState(1),[saved,B]=useState<Fare[]>([]),[modal,M]=useState<Fare|string>(''),[progress,P]=useState(-1),[msg,A]=useState('')
 const api=typeof window!=='undefined'&&['jormaprn.github.io','lennuleid.pages.dev','flytreasure.pages.dev'].includes(window.location.hostname)?'https://lennuleid-tll-rix-jp.jormaparn.chatgpt.site/api':'/api'
 function track(event:string,x?:Fare){
  if((navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true||navigator.doNotTrack==='1')return
  const domain=document.referrer?new URL(document.referrer).hostname:''
  const source=!domain||domain===location.hostname?'direct':/(^|\.)google\.[a-z.]+$/.test(domain)?'google':/(^|\.)(facebook|instagram|tiktok|linkedin|x)\.com$/.test(domain)?'social':'other'
  void fetch(api.replace(/\/api$/,'/traffic'),{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body:event+':'+(x?x.o+'-'+x.c:source),keepalive:true}).catch(()=>{})
 }
 const counted=useRef(false)
 useEffect(()=>{if(!counted.current){counted.current=true;track('view')}},[])
 function inspect(x:Fare){M(x);track('open',x)}
 async function read(){const r=await fetch(api+'',{cache:'no-store'});if(!r.ok)throw Error();const v=await r.json() as typeof data;set(v);return v}
 const busy=useRef(false)
 const [expanded,expand]=useState(false)
 const [filtersOpen,setFiltersOpen]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(modal){dialog.current?.showModal();document.body.style.overflow='hidden'}
 return()=>{document.body.style.overflow=''}},[modal])
 useEffect(()=>{
 try{B(JSON.parse(localStorage.lennud||'[]').filter(validFare))}catch{}
 const refresh=()=>read().catch(()=>A('Andmeid ei saanud laadida. Proovi uuesti.'))
 const open=()=>{if(!busy.current){void refresh();void sync()}}
 const restored=(e:PageTransitionEvent)=>{if(e.persisted)open()}
 open()
 window.addEventListener('pageshow',restored)
 const t=setInterval(()=>{if(!busy.current&&!document.hidden)refresh()},180000)
 return()=>{clearInterval(t);window.removeEventListener('pageshow',restored)}
 },[])
 async function sync(){
 if(busy.current)return
 busy.current=true
 P(0);A('');let done=0,fail=0
 try{for(let i=0;i*9<checkCount;i+=3)await Promise.all([i,i+1,i+2].filter(b=>b*9<checkCount).map(async b=>{try{const r=await fetch(api+'?batch='+b,{method:'POST',headers:{'x-sync':'1'}});if(!r.ok)throw Error();done+=(await r.json() as Status[]).length}catch{fail++}P(done)}))
 const v=await read();A(fail?'Osa hindade kontroll katkes. Säilitasin varasemad hinnad.':!v.status.some((s:Status)=>s.state.includes('leidu'))?'Uusi hindu ei saanud lugeda. Kuvan varem leitud hindu.':'')}catch{A('Kontroll katkes. Proovi uuesti.')}finally{busy.current=false;P(-1)}}
 function toggle(x:Fare){if(!saved.some(y=>id(y)===id(x)))track('save',x);const a=saved.some(y=>id(y)===id(x))?saved.filter(y=>id(y)!==id(x)):[...saved,x];B(a);try{localStorage.lennud=JSON.stringify(a)}catch{A('Brauser ei lubanud lemmikuid püsivalt salvestada.')}}
 const [start,F]=useState(''),[end,E]=useState(''),[back,R]=useState(''),[query,Q]=useState('')
 const [bag,G]=useState('')
 const extras=(x:Fare)=>luggage(x,n,bag)
 const total=(x:Fare)=>Math.round((x.p*n+extras(x).fee)*100)/100
 const details=typeof modal==='object'?extras(modal):null
 function column(key:string,name:string){
 const active=sort===key||sort==='-'+key,down=sort==='-'+key
 return <button className={active?'sorted':''} onClick={()=>S(sort===key?'-'+key:key)} aria-label={name+(active?(down?t(', kahanev'):t(', kasvav')):t(', sorteeri'))}>{name}{!active?<ArrowUpDown/>:down?<ArrowDown/>:<ArrowUp/>}</button>
 }
 function reset(){selectCountry('');G('');F('');E('');R('');Q('');O('');D('');S('price');N(1)}
 const all=tab===1?saved.filter(x=>x.d>=data.today).map(x=>data.rows.find(y=>id(y)===id(x))||{...x,seats:undefined}):data.rows
 const ranges=months(data.today,data.last,locale)
 const candidates=all.filter(x=>(!origin||x.o===origin)&&(!trip||(trip==='r')===!!x.r)&&(!x.seats||x.seats>=n)
 &&(!back||x.r===back)
 &&[x.city,translations[x.city]||x.city,x.c,x.o,x.air].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>a.p-b.p||Number(!!b.seats)-Number(!!a.seats))
 const keys=new Set<string>()
 const unique=candidates.filter(x=>{if(keys.has(id(x)))return false;keys.add(id(x));return true})
 const [country,selectCountry]=useState('')
 const matching=unique.filter(x=>(!start||x.d>=start)&&(!end||x.d<=end)&&(!start||!!end||x.d===start)).sort((a,b)=>{
 const dir=sort.startsWith('-')?-1:1,key=sort.replace('-','')
 if(key==='duration'&&(!a.r||!b.r))return Number(!!b.r)-Number(!!a.r)
 const diff=key==='duration'?nights(a)-nights(b):key==='date'?a.d.localeCompare(b.d):key==='city'?t(a.city).localeCompare(t(b.city),locale):key==='air'?a.air.localeCompare(b.air,locale):total(a)-total(b)
 return dir*diff||total(a)-total(b)||a.d.localeCompare(b.d)
 })
 const selected=country&&matching.some(x=>x.location?.[0]===country)?country:''
 const rows=matching.filter(x=>!selected||x.location?.[0]===selected)
 const pairs=new Set<string>()
 const offers=tab!==0||(trip!==''&&trip!=='r')?[]:[...(data.offers||[])]
 .filter(x=>(!origin||x.o===origin)&&(!selected||x.location?.[0]===selected)&&[x.city,t(x.city),x.c,x.o,x.air].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 .sort((a,b)=>a.p-b.p)
 .map(x=>({...x,dates:x.dates.filter(({d,r})=>{
 if((start&&(d<start||(!end&&d!==start)))||(end&&d>end)||(back&&r!==back))return false
 const key=id({...x,d,r})
 if(pairs.has(key))return false
 pairs.add(key);return true
 })})).filter(x=>x.dates.length)
 const mobileTags=[start&&(end?full(start)+' – '+full(end):full(start)),!start&&end&&(en?'Until ':'Kuni ')+full(end),back&&(en?'Return ':'Tagasi ')+full(back),trip&&(trip==='r'?t('Edasi-tagasi'):t('Üks suund')),n>1&&n+' '+t('reisijat'),bag&&(bag==='c'?t('Käsipagas igale reisijale'):bag==='h'?t('1 äraantav kohver'):t('Käsipagas ja 1 kohver'))].filter(Boolean)
 const last=data.rows.map(x=>x.checked).filter(Boolean).sort().pop()
 return <><header><nav><strong><img src="./flytreasure-04.png" width="42" height="42" alt=""/><span>Fly<em>Treasure</em></span></strong>{[t('Lennud'),t('Salvestatud')].map((l,i)=><button key={i} aria-pressed={tab===i} className={tab===i?'on':''} onClick={()=>{T(i);setFiltersOpen(false);selectCountry('');if(tab!==i){F('');E('');R('');Q('');O('');D('')}}}>{[<Plane key="a"/>,<Bookmark key="b"/>][i]}{l}{i===1&&saved.length>0?' '+saved.length:''}</button>)}<div className="utilities"><button type="button" className="lang" onClick={switchLanguage} title={en?'Eesti keel':'English'} aria-label={en?'Eesti keel':'English'}>{en?'ET':'EN'}</button><Theme en={en}/><button className="bell" onClick={()=>M('Graafik')} aria-label={t('Teavitused')}><Bell/></button></div></nav></header>
 <main><section><small><CalendarDays/>{data.today?new Date(data.today).toLocaleDateString(locale,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}):t('Tallinn, Riia ja Tartu')}</small>
 <h1>{[t('Soodsaimad lennuleiud'),t('Salvestatud lennud')][tab]}</h1>
 <p>{[t('Lennud Tallinnast, Riiast ja Tartust')+(en?' · Starting fares observed within 14 hours':' · Viimase 14 tunni jooksul nähtud alghinnad'),t('Selles brauseris meelde jäetud pakkumised')][tab]}</p>
 <div className="sync"><button className="blue" onClick={sync} disabled={progress>=0}><RefreshCw className={progress>=0?'spin':''}/>{progress>=0?t('Uuendan ')+Math.round(progress*100/checkCount)+'%':t('Värskenda')}</button><small><Clock3/>{last?(en?'Latest observation ':'Viimane hinnavaatlus ')+time(last):t('Kontrollin hindu')}</small></div></section>
 {msg&&<aside role="status">{t(msg)}<button aria-label={t('Peida teade')} onClick={()=>A('')}><X/></button></aside>}
 <div className={filtersOpen?"finder is-open":"finder"}><div className="filters"><div className="seg">{['','TLL','RIX','TAY'].map((o,i)=><button key={i} className={origin===o?'active':''} onClick={()=>O(o)}>{[t('Kõik'),'Tallinn',t('Riia'),'Tartu'][i]}</button>)}</div>
 <label><ArrowLeftRight/><select aria-label={t('Lennu tüüp')} value={trip} onChange={e=>{D(e.target.value);if(e.target.value==='o')R('')}}><option value="">{t('Kõik lennud')}</option><option value="r">{t('Edasi-tagasi')}</option><option value="o">{t('Üks suund')}</option></select><ChevronDown/></label>
 <label><Users/><select aria-label={t('Täiskasvanute arv')} value={n} onChange={e=>N(+e.target.value)}>{[1,2,3,4,5,6].map(k=><option key={k} value={k}>{k} {k===1?t('reisija'):t('reisijat')}</option>)}</select><ChevronDown/></label>
 <label><Luggage/><select aria-label={t('Pagas')} value={bag} onChange={e=>G(e.target.value)}><option value="">{t('Lisapagasita')}</option><option value="c">{t('Käsipagas igale reisijale')}</option><option value="h">{t('1 äraantav kohver')}</option><option value="both">{t('Käsipagas ja 1 kohver')}</option></select><ChevronDown/></label></div>
 {bag&&<p className="baginfo">{en?'Estimated extra cost included for ':'Hind sisaldab hinnangulist lisatasu '}{bag==='c'?t('iga reisija suurema käsipagasi'):bag==='h'?t('ühe ühise äraantava kohvri'):t('iga reisija suurema käsipagasi ja ühe ühise äraantava kohvri')}{en?'. See flight details for price ranges.':' eest kogu reisi kohta. Hinnavahemikke näed lennu detailides.'}</p>}
 <div className="searchbox">
 <label className="query"><span>{t('Sihtkoht või lennufirma')}</span><Search className="mobile"/><input enterKeyHint="search" type="search" value={query} placeholder={t('Linn, kood või lennufirma')} onChange={e=>Q(e.target.value)}/></label>
 <button type="button" className="mobile refine" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(!filtersOpen)}><SlidersHorizontal/>{en?'Filters':'Filtrid'}{mobileTags.length?' ('+mobileTags.length+')':''}</button>
 <label>{t('Väljumine')}<input type="date" max={data.last} min={tab?'':data.today} value={start} onChange={e=>{const v=e.target.value;F(v);if(v>end)E('');if(v>back&&back){R('');D('')}}}/></label>
 <label>{t('Väljumine kuni')}<input type="date" max={data.last} min={start||data.today} value={end} onChange={e=>E(e.target.value)}/></label>
 <label>{t('Tagasilend')}<input type="date" min={start||data.today} value={back} onChange={e=>{R(e.target.value);if(e.target.value)D('r');else if(trip==='r')D('')}}/></label>
 <button onClick={reset}>{t('Tühjenda filtrid')}</button></div>
 <div className="mobile extras">{!filtersOpen&&mobileTags.length>0&&<><button className="tags" onClick={()=>setFiltersOpen(true)}>{mobileTags.join(' · ')}</button><button className="clear" aria-label={t('Tühjenda filtrid')} onClick={reset}><X/></button></>}{filtersOpen&&<button className="apply blue" onClick={()=>setFiltersOpen(false)}>{en?'Show results':'Näita tulemusi'} ({rows.length})</button>}</div></div>
 {tab===0&&data.today&&<div className={'period'+(expanded?' expanded':'')}><div><b>{t('Väljumised 12 kuu jooksul')}</b><small>{full(data.today)} – {full(data.last)}</small><button className="calendar-toggle" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?t('Peida kuud'):t('Vali kuu')}<ChevronDown/></button></div>
 <div className="months"><button aria-pressed={!start&&!end} onClick={()=>{F('');E('');expand(false)}}>{t('Kõik kuud')} <span>{unique.length}</span></button>
 {ranges.map(m=><button key={m.key} aria-pressed={start===m.from&&end===m.to} onClick={()=>{F(m.from);E(m.to);expand(false);if(back&&back<m.from){R('');D('')}}}>{m.label} <span>{unique.filter(x=>x.d.startsWith(m.key)).length}</span></button>)}</div></div>}
 <FlightMap fares={matching.map(x=>({location:x.location,amount:total(x)}))} selected={selected} choose={selectCountry} en={en} cash={cash} estimate={!!bag||n>1}/>
 <div className="summary"><b aria-live="polite">{data.today?rows.length+(rows.length===1?t(' lend'):t(' lendu')):t('Laadin…')}</b><small>{t('Ühe päeva jaoks vali ainult väljumine. Vahemiku jaoks lisa lõppkuupäev.')}</small></div>
 {offers.length>0&&<details className="deals">
 <summary>{en?'Round-trip deals':'Edasi-tagasi pakkumised'} ({offers.length}) · {en?'from ':'alates '}{cash(offers[0].p)}{en?' per person':' inimese kohta'}</summary>
 <p>{en?'Starting prices are per person for the route. Select sample dates to check the actual fare and baggage for your group.':'Alghind kehtib marsruudile ühe inimese kohta. Vali näidiskuupäevad, et kontrollida oma seltskonna hinda ja pagasit.'}</p>
 {offers.map(x=><details key={[x.o,x.c,x.air,x.p,x.dates[0].d,x.dates[0].r].join('-')}>
 <summary>{x.o} ↔ {t(x.city)} · {x.air} · {en?'from ':'alates '}{cash(x.p)} ({x.dates.length})</summary>
 <div>{x.dates.map(({d,r})=>{const flight={...x,d,r};return <a key={d+r} href={buy(flight,n)} target="_blank" rel="noreferrer" onClick={()=>track('buy',flight)}>{full(d)} – {full(r)} ↗</a>})}</div>
 </details>)}</details>}
 <div className="table"><div className="row head"><span>#</span>{column('city',t('Sihtkoht'))}{column('date',t('Kuupäev'))}{column('duration',t('Kestus'))}{column('air',t('Lennufirma'))}{column('price',t('Hind'))}</div>
 {rows.map((x,i)=>{let stale=tab===1&&!data.rows.some(y=>id(y)===id(x));let marked=saved.some(y=>id(y)===id(x));return <div key={id(x)} className="row"><span className="rank">{i+1}</span><button className="dest" onClick={()=>inspect(x)}><b>{t(x.city)}</b><small>{x.o} {x.r?<ArrowLeftRight/>:<ArrowRight/>} {x.c}</small></button>
 <div><b>{full(x.d)}{x.r?' – '+full(x.r):''}</b><small>{x.r?t('Edasi-tagasi'):t('Üks suund')}</small>{[x.outTimes,x.backTimes].map((times,i)=>times?.length?<small key={i} className="departureTimes">{x.r?(i?'← ':'→ '):(en?'Direct ':'Otse ')}{times.length===1?times[0].split(' ')[0]:times.map(line=>line.slice(0,5)).join(' · ')}</small>:null)}</div><div className="stay" data-oneway={!x.r}>{x.r?nights(x)+(nights(x)===1?t(' öö'):t(' ööd')):'–'}</div>
 <div className="carrier"><div className="air"><i className={x.air.split(' ')[0]}><Plane fill="currentColor"/></i>{x.air}</div><small className={x.seats?'known':''}>{x.seats?(en?x.seats+' seats left':x.seats+' kohta alles'):(en?'Seats unknown':'Kohti teadmata')}</small></div>
 <div className="price"><b>{stale?t('Varasem hind'):(bag||n>1?'≈ ':'')+cash(total(x))}</b><small>{stale?cash(total(x)):bag?t('Pagas +')+cash(extras(x).fee):n>1?t('Hinnang'): t('Vaadatud ')+(x.checked?time(x.checked):date(x.seen))}</small></div>
 <button className="view" aria-label={t('Vaata lendu ')+t(x.city)+' '+full(x.d)} onClick={()=>inspect(x)}>{t('Vaata lendu')}</button><button className="save" aria-pressed={marked} aria-label={(marked?t('Eemalda '):t('Salvesta '))+t(x.city)+' '+full(x.d)+' '+x.o} onClick={()=>toggle(x)}><Bookmark fill={marked?'#1262da':'none'} color={marked?'#1262da':'currentColor'}/></button></div>})}
 {!rows.length&&<p>{!data.today?t('Laadin lende…'):tab?t('Sobivaid salvestatud lende pole. Lisa lend järjehoidja ikooniga.'):t('Selleks ajaks pole veel hindu leitud. Vali teine kuu või tühjenda filtrid.')}{data.today&&<button className="mobile blue" onClick={reset}>{t('Tühjenda filtrid')}</button>}</p>}</div>
 <footer>{t('Hinnad võivad muutuda. Lõpliku hinna, pagasi ja vabade kohtade arvu kinnitab müüja.')}</footer>
 </main>
 {modal&&<dialog ref={dialog} aria-label={t(typeof modal==="string"?"Kontrollide ajakava":"Lennu üksikasjad")} className="shade" onCancel={()=>M('')} onClick={()=>M('')}><div onClick={e=>e.stopPropagation()}><button autoFocus onClick={()=>M('')} aria-label={t('Sulge')}><X/></button>
 {typeof modal==='string'?<><h2>{t('Kontrollide ajakava')}</h2><p>{t('Eesti aja järgi iga päev')}</p><p>{t('Otsingud kell 09.00, 15.00 ja 20.00')}</p><p>{t('ChatGPT päevakokkuvõte kell 12.00')}</p><small>{t('Telefonis teavituse saamiseks luba ChatGPT teavitused.')}</small></>:<><Ticket color="#1262da"/><h2>{modal.o==='TLL'?'Tallinn':modal.o==='TAY'?'Tartu':t('Riia')} – {t(modal.city)}</h2><p>{modal.air} · {modal.o} – {modal.c}</p>
 {Object.entries({'Väljumine':full(modal.d),'Tagasilend':modal.r?full(modal.r):t('Üks suund'),'Reisi kestus':modal.r?nights(modal)+(nights(modal)===1?t(' öö'):t(' ööd')):t('Tagasilend puudub'),'Vabu kohti':modal.seats?modal.seats+(modal.checked?' · '+time(modal.checked):''):t('Teadmata'),'Reisijaid':n,'Hind reisijale':cash(modal.p),'Hinna vaatlus':modal.checked?time(modal.checked):full(modal.seen)}).map(([k,v])=><article key={k}>{t(k)}<b>{v}</b></article>)}
 {!data.rows.some(x=>id(x)===id(modal)&&x.p===modal.p)&&<p role="status">{en?'This saved price is no longer confirmed.':'See hind ei ole enam kinnitatud.'}</p>}
 {sources[modal.src]&&<p><a href={sources[modal.src]} rel="noreferrer" target="_blank">{en?'Check source':'Kontrolli allikat'} · {new URL(sources[modal.src]).hostname.replace(/^www\./,'')}</a></p>}
 <PriceTrend key={id(modal)} fare={modal} api={api} en={en}/>
 <FlightTimes key={id(modal)} fare={modal} en={en} api={api}/>
 <small>{en?'Seat counts apply to the displayed fare at the time checked. Confirm availability with the seller.':'Kohtade arv kehtib näidatud hinnale kontrollimise hetkel. Kinnita saadavus müüja juures.'}</small>{details&&<div className="fees"><b>{t('Pagasi lisakulu kogu reisile')}</b><small>{n} {n===1?t('reisija'):t('reisijat')} · {details.count} {details.count===1?t('suund'):t('suunda')} · {t("Piletid")} {cash(n*modal.p)}</small>
 {([['',t('Lisapagasita'),null],['c',t('Suurem käsipagas × ')+n,details.cabin],['h',t('1 kohver · ')+details.rate.kg+' kg',details.hold],['both',t('Mõlemad'),{lo:details.cabin.lo+details.hold.lo,hi:details.cabin.hi+details.hold.hi,mid:details.cabin.mid+details.hold.mid}]] as const).map(([k,label,amount])=><button key={k} aria-pressed={bag===k} onClick={()=>G(k)}><span>{label}{amount&&<small>{cash(amount.lo)} – {cash(amount.hi)}</small>}</span><b>+{cash(amount?.mid||0)}</b></button>)}
 <small>{details.rate.link?t('Aluseks on lennufirma Euroopa lendude veebihinnad. '):t('Ligikaudne eelarve, konkreetne piletitariif on teadmata. ')}{t('Arvutus kasutab hinnavahemiku keskpunkti. Väike istmealune kott on arvestatud piletihinda. Jätkulendudel võib lisanduda tasu iga lennu eest.')} {details.rate.link&&<a href={details.rate.link} target="_blank" rel="noreferrer">{t('Hinnakiri')}</a>}</small></div>}
 <h2>{cash(total(modal))} <small>{t('hinnang kokku')}</small></h2><p>{t('Vali pagas ostulehel uuesti ja kontrolli lõpphinda.')}</p><a className="blue" onClick={()=>track('buy',modal)} href={buy(modal,n)} target="_blank" rel="noreferrer">{t('Otsi pileteid ·')} {modal.air==='Ryanair'?'Ryanair':'KAYAK'}</a></>}
 </div></dialog>}</>}
