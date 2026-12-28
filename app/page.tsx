'use client'
import Theme from './Theme'
import {months} from './period'
import {useEffect,useState,useRef} from 'react'
import {Plane,RefreshCw,Bookmark,Bell,Globe2,ChevronDown,ArrowRight,ArrowLeftRight,X,Clock3,CalendarDays,Luggage,ArrowUpDown,ArrowUp,ArrowDown,Users,Ticket} from 'lucide-react'
import {luggage} from './bags'
import urls from './sources.json'
import seed from './seed.json'
type Fare=typeof seed[number]&{seats?:number}
type Status={src:number,state:string,hints:string[],time:string}
const full=(d:string)=>d.split('-').reverse().join('.')
const date=(d:string)=>new Date(d).toLocaleDateString('et-EE',{day:'numeric',month:'short',timeZone:'UTC'})
const cash=(p:number)=>p.toFixed(2).replace('.',',')+' €'
const id=(x:Fare)=>[x.o,x.c,x.d,x.r,x.air].join('_')
const host=(i:number)=>urls[i].split('/')[2].replace('www.','')
const time=(s:string)=>new Date(s).toLocaleString('et-EE',{timeZone:'Europe/Tallinn',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
const nights=(x:Fare)=>x.r?(Date.parse(x.r)-Date.parse(x.d))/86400000:0
function buy(x:Fare,n:number){
 if(x.air==='Ryanair')return 'https://www.ryanair.com/gb/en/trip/flights/select?'+new URLSearchParams({adults:String(n),teens:'0',children:'0',infants:'0',dateOut:x.d,dateIn:x.r||'',isConnectedFlight:'false',isReturn:String(!!x.r),originIata:x.o,destinationIata:x.c,discount:'0',promoCode:''})
 return 'https://www.kayak.com/flights/'+x.o+'-'+x.c+'/'+x.d+(x.r?'/'+x.r:'')+'/'+n+'adults?sort=price_a&currency=EUR'
}
export default function Page(){
 const [data,set]=useState<{rows:Fare[],status:Status[],today:string,last:string}>({rows:[],status:[],today:'',last:''}),[tab,T]=useState(0),[origin,O]=useState(''),[trip,D]=useState(''),[sort,S]=useState('price'),[n,N]=useState(1),[saved,B]=useState<Fare[]>([]),[modal,M]=useState<Fare|string>(''),[progress,P]=useState(-1),[msg,A]=useState('')
 async function read(){const r=await fetch('/api',{cache:'no-store'});if(!r.ok)throw Error();const v=await r.json() as typeof data;set(v);return v}
 const busy=useRef(false)
 const [expanded,expand]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(modal){dialog.current?.showModal();document.body.style.overflow='hidden'}
 return()=>{document.body.style.overflow=''}},[modal])
 useEffect(()=>{
 try{B(JSON.parse(localStorage.lennud||'[]'))}catch{}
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
 try{for(let i=0;i*9<urls.length;i+=3)await Promise.all([i,i+1,i+2].filter(b=>b*9<urls.length).map(async b=>{try{const r=await fetch('/api?batch='+b,{method:'POST',headers:{'x-sync':'1'}});if(!r.ok)throw Error();done+=(await r.json() as Status[]).length}catch{fail++}P(done)}))
 const v=await read();A(fail?'Osa allikate kontroll katkes. Säilitasin varasemad hinnad.':!v.status.some((s:Status)=>s.state.includes('leidu'))?'Uusi hindu ei saanud lugeda. Kuvan varem leitud hindu.':'')}catch{A('Kontroll katkes. Proovi uuesti.')}finally{busy.current=false;P(-1)}}
 function toggle(x:Fare){const a=saved.some(y=>id(y)===id(x))?saved.filter(y=>id(y)!==id(x)):[...saved,x];B(a);try{localStorage.lennud=JSON.stringify(a)}catch{A('Brauser ei lubanud lemmikuid püsivalt salvestada.')}}
 const [start,F]=useState(''),[end,E]=useState(''),[back,R]=useState(''),[query,Q]=useState('')
 const [bag,G]=useState('')
 const extras=(x:Fare)=>luggage(x,n,bag)
 const total=(x:Fare)=>Math.round((x.p*n+extras(x).fee)*100)/100
 const details=typeof modal==='object'?extras(modal):null
 function column(key:string,name:string){
 const active=sort===key||sort==='-'+key,down=sort==='-'+key
 return <button className={active?'sorted':''} onClick={()=>S(sort===key?'-'+key:key)} aria-label={name+(active?(down?', kahanev':', kasvav'):', sorteeri')}>{name}{!active?<ArrowUpDown/>:down?<ArrowDown/>:<ArrowUp/>}</button>
 }
 function reset(){G('');F('');E('');R('');Q('');O('');D('');S('price');N(1)}
 const all=tab===1?saved.filter(x=>x.d>=data.today).map(x=>data.rows.find(y=>id(y)===id(x))||x):data.rows
 const ranges=months(data.today,data.last)
 const candidates=all.filter(x=>(!origin||x.o===origin)&&(!trip||(trip==='r')===!!x.r)&&(!x.seats||x.seats>=n)
 &&(!back||x.r===back)
 &&[x.city,x.c,x.o,x.air].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>a.p-b.p)
 const keys=new Set<string>()
 const unique=candidates.filter(x=>{if(keys.has(id(x)))return false;keys.add(id(x));return true})
 const rows=unique.filter(x=>(!start||x.d>=start)&&(!end||x.d<=end)&&(!start||!!end||x.d===start)).sort((a,b)=>{
 const dir=sort.startsWith('-')?-1:1,key=sort.replace('-','')
 if(key==='duration'&&(!a.r||!b.r))return Number(!!b.r)-Number(!!a.r)
 const diff=key==='duration'?nights(a)-nights(b):key==='date'?a.d.localeCompare(b.d):key==='city'?a.city.localeCompare(b.city,'et'):key==='air'?a.air.localeCompare(b.air,'et'):total(a)-total(b)
 return dir*diff||total(a)-total(b)||a.d.localeCompare(b.d)
 })
 const last=data.status.map(x=>x.time).sort().pop()
 return <><header><nav><strong><img src="/mark.png" width="42" height="42" alt=""/><span>Lennu<em>leid</em></span></strong>{['Lennud','Salvestatud','Allikad'].map((l,i)=><button key={i} aria-pressed={tab===i} className={tab===i?'on':''} onClick={()=>{T(i);if(tab!==i){F('');E('');R('');Q('');O('');D('')}}}>{[<Plane key="a"/>,<Bookmark key="b"/>,<Globe2 key="c"/>][i]}{l}{i===1&&saved.length>0?' '+saved.length:''}</button>)}<div className="utilities"><Theme/><button className="bell" onClick={()=>M('Graafik')} aria-label="Teavitused"><Bell/></button></div></nav></header>
 <main><section><small><CalendarDays/>{data.today?new Date(data.today).toLocaleDateString('et-EE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Tallinn, Riia ja Tartu'}</small>
 <h1>{['Päeva lennuleiud','Salvestatud lennud','Lennuallikad'][tab]}</h1>
 <p>{['Lennud Tallinnast, Riiast ja Tartust','Selles brauseris meelde jäetud pakkumised','93 jälgitavat veebilehte'][tab]}</p>
 <div className="sync"><button className="blue" onClick={sync} disabled={progress>=0}><RefreshCw className={progress>=0?'spin':''}/>{progress>=0?'Uuendan '+progress+' / '+urls.length:'Värskenda'}</button><small><Clock3/>{last?'Kontrollitud '+time(last):'Kontrollin hindu'}</small></div></section>
 {msg&&<aside role="status">{msg}<button aria-label="Peida teade" onClick={()=>A('')}><X/></button></aside>}
 {tab===2?<><p>Kuupäevata vihjed jäävad edetabelist välja. Veakood näitab, et kontroll ebaõnnestus.</p>{urls.map((url,i)=>{const s=data.status.find(x=>x.src===i);return <article key={url}><a href={url} target="_blank" rel="noreferrer">{i+1}. {url.slice(8)}</a><small>{s?s.state+' · '+time(s.time):'Ootab kontrolli'}</small>{s?.hints.map(h=><p key={h}>{h}</p>)}</article>})}</>:<>
 <div className="filters"><div className="seg">{['','TLL','RIX','TAY'].map((o,i)=><button key={i} className={origin===o?'active':''} onClick={()=>O(o)}>{['Kõik','Tallinn','Riia','Tartu'][i]}</button>)}</div>
 <label><ArrowLeftRight/><select aria-label="Lennu tüüp" value={trip} onChange={e=>{D(e.target.value);if(e.target.value==='o')R('')}}><option value="">Kõik lennud</option><option value="r">Edasi-tagasi</option><option value="o">Üks suund</option></select><ChevronDown/></label>
 <label><Users/><select aria-label="Täiskasvanute arv" value={n} onChange={e=>N(+e.target.value)}>{[1,2,3,4,5,6].map(k=><option key={k} value={k}>{k} {k===1?'reisija':'reisijat'}</option>)}</select><ChevronDown/></label>
 <label><Luggage/><select aria-label="Pagas" value={bag} onChange={e=>G(e.target.value)}><option value="">Lisapagasita</option><option value="c">Käsipagas igale reisijale</option><option value="h">1 äraantav kohver</option><option value="both">Käsipagas ja 1 kohver</option></select><ChevronDown/></label></div>
 {bag&&<p className="baginfo">Hind sisaldab hinnangulist lisatasu {bag==='c'?'iga reisija suurema käsipagasi':bag==='h'?'ühe ühise äraantava kohvri':'iga reisija suurema käsipagasi ja ühe ühise äraantava kohvri'} eest kogu reisi kohta. Hinnavahemikke näed lennu detailides.</p>}
 <div className="searchbox">
 <label>Sihtkoht või lennufirma<input type="search" value={query} placeholder="Linn, kood või lennufirma" onChange={e=>Q(e.target.value)}/></label>
 <label>Väljumine<input type="date" max={data.last} min={tab?'':data.today} value={start} onChange={e=>{const v=e.target.value;F(v);if(v>end)E('');if(v>back&&back){R('');D('')}}}/></label>
 <label>Väljumine kuni<input type="date" max={data.last} min={start||data.today} value={end} onChange={e=>E(e.target.value)}/></label>
 <label>Tagasilend<input type="date" min={start||data.today} value={back} onChange={e=>{R(e.target.value);if(e.target.value)D('r');else if(trip==='r')D('')}}/></label>
 <button onClick={reset}>Tühjenda filtrid</button></div>
 {tab===0&&data.today&&<div className={'period'+(expanded?' expanded':'')}><div><b>Väljumised 12 kuu jooksul</b><small>{full(data.today)} – {full(data.last)}</small><button className="calendar-toggle" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Peida kuud':'Vali kuu'}<ChevronDown/></button></div>
 <div className="months"><button aria-pressed={!start&&!end} onClick={()=>{F('');E('');expand(false)}}>Kõik kuud <span>{unique.length}</span></button>
 {ranges.map(m=><button key={m.key} aria-pressed={start===m.from&&end===m.to} onClick={()=>{F(m.from);E(m.to);expand(false);if(back&&back<m.from){R('');D('')}}}>{m.label} <span>{unique.filter(x=>x.d.startsWith(m.key)).length}</span></button>)}</div></div>}
 <div className="summary"><b aria-live="polite">{data.today?rows.length+(rows.length===1?' lend':' lendu'):'Laadin…'}</b><small>Ühe päeva jaoks vali ainult väljumine. Vahemiku jaoks lisa lõppkuupäev.</small></div>
 <div className="table"><div className="row head"><span>#</span>{column('city','Sihtkoht')}{column('date','Kuupäev')}{column('duration','Kestus')}{column('air','Lennufirma')}{column('price','Hind')}</div>
 {rows.map((x,i)=>{let stale=tab===1&&!data.rows.some(y=>id(y)===id(x));let marked=saved.some(y=>id(y)===id(x));return <div key={id(x)} className="row"><span className="rank">{i+1}</span><button className="dest" onClick={()=>M(x)}><b>{x.city}</b><small>{x.o} {x.r?<ArrowLeftRight/>:<ArrowRight/>} {x.c}</small></button>
 <div><b>{full(x.d)}{x.r?' – '+full(x.r):''}</b><small>{x.r?'Edasi-tagasi':'Üks suund'}</small></div><div className="stay">{x.r?nights(x)+(nights(x)===1?' öö':' ööd'):'–'}</div>
 <div className="air"><i className={x.air.split(' ')[0]}><Plane fill="currentColor"/></i>{x.air}</div>
 <div className="price"><b>{bag?'≈ ':''}{cash(total(x))}</b><small>{stale?'Varasem hind':bag?'Pagas +'+cash(extras(x).fee):n>1?'Hinnang': 'Vaadatud '+date(x.seen)}</small></div>
 <button className="view" aria-label={'Vaata lendu '+x.city+' '+full(x.d)} onClick={()=>M(x)}>Vaata lendu</button><button className="save" aria-pressed={marked} aria-label={(marked?'Eemalda ':'Salvesta ')+x.city+' '+full(x.d)+' '+x.o} onClick={()=>toggle(x)}><Bookmark fill={marked?'#1262da':'none'} color={marked?'#1262da':'currentColor'}/></button></div>})}
 {!rows.length&&<p>{!data.today?'Laadin lende…':tab?'Sobivaid salvestatud lende pole. Lisa lend järjehoidja ikooniga.':'Selleks ajaks pole veel hindu leitud. Vali teine kuu või tühjenda filtrid.'}</p>}</div>
 <footer>Hinnad võivad muutuda. Lõpliku hinna, pagasi ja vabade kohtade arvu kinnitab müüja. <button onClick={()=>{T(2);window.scrollTo(0,0)}}>Vaata allikaid</button></footer></>}
 </main>
 {modal&&<dialog ref={dialog} aria-label={typeof modal==="string"?"Kontrollide ajakava":"Lennu üksikasjad"} className="shade" onCancel={()=>M('')} onClick={()=>M('')}><div onClick={e=>e.stopPropagation()}><button autoFocus onClick={()=>M('')} aria-label="Sulge"><X/></button>
 {typeof modal==='string'?<><h2>Kontrollide ajakava</h2><p>Eesti aja järgi iga päev</p><p>Otsingud kell 09.00, 15.00 ja 20.00</p><p>ChatGPT päevakokkuvõte kell 12.00</p><small>Telefonis teavituse saamiseks luba ChatGPT teavitused.</small></>:<><Ticket color="#1262da"/><h2>{modal.o==='TLL'?'Tallinn':modal.o==='TAY'?'Tartu':'Riia'} – {modal.city}</h2><p>{modal.air} · {modal.o} – {modal.c}</p>
 {Object.entries({'Väljumine':full(modal.d),'Tagasilend':modal.r?full(modal.r):'Üks suund','Reisi kestus':modal.r?nights(modal)+(nights(modal)===1?' öö':' ööd'):'Tagasilend puudub','Lennuaeg':'Kontrolli müüjalt','Vabu kohti':modal.seats||'Teadmata','Reisijaid':n,'Hind reisijale':cash(modal.p),'Hinna vaatlus':full(modal.seen)}).map(([k,v])=><article key={k}>{k}<b>{v}</b></article>)}
 {details&&<div className="fees"><b>Pagasi lisakulu kogu reisile</b><small>{n} reisijat · {details.count} {details.count===1?'suund':'suunda'} · Piletid {cash(n*modal.p)}</small>
 {([['','Lisapagasita',null],['c','Suurem käsipagas × '+n,details.cabin],['h','1 kohver · '+details.rate.kg+' kg',details.hold],['both','Mõlemad',{lo:details.cabin.lo+details.hold.lo,hi:details.cabin.hi+details.hold.hi,mid:details.cabin.mid+details.hold.mid}]] as const).map(([k,label,amount])=><button key={k} aria-pressed={bag===k} onClick={()=>G(k)}><span>{label}{amount&&<small>{cash(amount.lo)} – {cash(amount.hi)}</small>}</span><b>+{cash(amount?.mid||0)}</b></button>)}
 <small>{details.rate.link?'Aluseks on lennufirma Euroopa lendude veebihinnad. ':'Ligikaudne eelarve, konkreetne piletitariif on teadmata. '}Arvutus kasutab hinnavahemiku keskpunkti. Väike istmealune kott on arvestatud piletihinda. Jätkulendudel võib lisanduda tasu iga lennu eest. {details.rate.link&&<a href={details.rate.link} target="_blank" rel="noreferrer">Hinnakiri</a>}</small></div>}
 <h2>{cash(total(modal))} <small>hinnang kokku</small></h2><a href={urls[modal.src]} rel="noreferrer" target="_blank">Allikas · {host(modal.src)}</a><p>Vali pagas ostulehel uuesti ja kontrolli lõpphinda.</p><a className="blue" href={buy(modal,n)} target="_blank" rel="noreferrer">Otsi pileteid · {modal.air==='Ryanair'?'Ryanair':'KAYAK'}</a></>}
 </div></dialog>}</>}
