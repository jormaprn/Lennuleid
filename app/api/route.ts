import {collect} from './trip'
import {lookup,ryanair} from './times'
import places from './airports.json'
import {seats} from './seats'
const airports: Record<string,(string|number)[]>=places
import {eq,sql} from 'drizzle-orm'
import {env} from 'cloudflare:workers'
import {until} from '../period'
import {getDb} from '../../db'
import {checks} from '../../db/schema'
import sources from '../sources.json'
import cities from '../cities.json'
import seed from '../seed.json'
export const dynamic='force-dynamic'
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'})
const clean=(s:string)=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]*>/gi,' ').replace(/&nbsp;|&#160;|\s/g,' ').replace(/&euro;|&#8364;/g,'€').replace(/&ndash;|&#8211;/g,'–').replace(/ +/g,' ').trim()
function parse(html:string,src:number){
 const rows:any[]=[], hints:string[]=[]
 const seen=today(),year=Number(seen.slice(0,4))
 if(src>=88){
 const names:Record<string,string>={VNO:'Vilnius',FCO:'Rooma',CPH:'Kopenhaagen',MAD:'Madrid'}
 const plain=clean(html).replace(/&mdash;|&#8212;/g,'–')
 for(const m of plain.matchAll(/(TLL|RIX)\s*[–—-]\s*([A-Z]{3}),\s*\w+\s+20\d\d,\s*(\d\d)\.(\d\d)\.(20\d\d):\s*From\s*€\s*(\d+(?:[.,]\d+)?)\s*Flight Type:\s*One Way/gi)){
 const d=m[5]+'-'+m[4]+'-'+m[3]
 if(names[m[2]]&&!rows.some(x=>x.d===d))rows.push({o:m[1],c:m[2],air:'airBaltic',p:Number(m[6].replace(',','.')),city:names[m[2]],d,src,seen,seats:seats(plain.slice(m.index!+m[0].length).split(/(?:TLL|RIX)\s*[–—-]/)[0].slice(0,100))})
 }
 }
 if(src===87){
 const months=['jaan','veebr','märts','apr','mai','juuni','juuli','aug','sept','okt','nov','dets']
 const iso=(v:string)=>{
 const [day,mon,y]=v.replaceAll('.','').split(' ')
 const m=months.findIndex(t=>t.startsWith(mon)||mon.startsWith(t))+1
 return m?y+'-'+String(m).padStart(2,'0')+'-'+day.padStart(2,'0'):''
 }
 const plain=clean(html).replace(/&mdash;|&#8212;/g,'–')
 for(const part of plain.split(/TAY\s*[–—-]\s*/).slice(1)){
 const m=part.match(/^([A-Z]{3})\s+Tartu\s*[-–]\s*(.{1,55}?)\s+[ETKNRLP]\s+(\d{1,2}\.? [a-zäõüö]+\.? 20\d\d)\s*[–—-]\s*[ETKNRLP]\s+(\d{1,2}\.? [a-zäõüö]+\.? 20\d\d)\s+Alates\s+([\d ,.]+)\s*€/i)
 if(!m)continue
 const d=iso(m[3]),r=iso(m[4]),p=Number(m[5].replaceAll(' ','').replace(',','.'))
 if(d>seen&&r>d&&p>0)rows.push({o:'TAY',c:m[1],city:m[2],d,r,p,air:'Finnair',src,seen,seats:seats(part.slice(m[0].length, m[0].length+100).split('Broneeri')[0])})
 }
 }
 if(src===13||src===14){
 for(const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
 const [name,air,price,,days]=Array.from(tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>clean(m[1]))
 if(!days||!price.includes('€')||!air||/ferry/i.test(air))continue
 const city=cities.find(c=>c[0]===name)
 if(!city)continue
 for(const item of days.split(',')){
 let y=year,prior=seen
 const dates=Array.from(item.matchAll(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?: (20\d\d))?/g),m=>{
 const suffix='-'+String(1+'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2])/3).padStart(2,'0')+'-'+m[1].padStart(2,'0')
 if(m[3])y=+m[3];else if(y+suffix<prior)y++
 const weekday=item.slice(0,m.index).trim().slice(-3)
 if(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(weekday)&&new Date(y+suffix).toUTCString().slice(0,3)!==weekday)return ''
 prior=y+suffix
 return y+suffix})
 const [d,r]=dates,p=parseFloat(price.replace(',','.'))
 if(dates.includes('')||!d||d<seen||!p||p<1||r&&r<=d||/[–—-]/.test(item)&&!r)continue
 rows.push({src,seen,o:src===13?'TLL':'RIX',c:name==='London'&&air==='airBaltic'?'LGW':name==='Istanbul'&&air==='Pegasus'?'SAW':city[1],city:city[2]||name,air,d,r,p,seats:seats(days.includes(',')?item:clean(tr))})
 }}}
 for(const m of html.matchAll(/<a\b[^>]*>([\s\S]{1,1600}?)<\/a>/gi)){
 const t=clean(m[1])
 if(/Tartu|TAY|Tallinn|Riiast|Rīga|Riga|TLL|RIX/i.test(t)&&/\d\s*(€|EUR)|€\s*\d/i.test(t)&&t.length<170&&!hints.includes(t))hints.push(t)
 if(hints.length>=6)break
 }
 const limit=until(seen);return {rows:rows.filter(x=>x.d>=seen&&x.d<=limit),hints}
}
async function scan(src:number,prior?:any){
 const trip=[0,25,26].includes(src)
 if(trip&&prior?.trip&&Date.now()-Date.parse(prior.time)<1800000&&prior.trip.day===today())return prior
 let state='Ei saanud lugeda',rows:any[]=[],hints:string[]=[]
 try{
 const res=await fetch(sources[src],{signal:AbortSignal.timeout(10500),headers:{Accept:'text/html'},cache:'no-store'})
 if(!res.ok){state='HTTP '+res.status;await res.body?.cancel()}
 else{
 const reader=res.body!.getReader(),dec=new TextDecoder()
 let html=''
 while(html.length<1600000){const {done,value}=await reader.read();if(done)break;html+=dec.decode(value,{stream:true})}
 await reader.cancel()
 if(/captcha|just a moment|access denied/i.test(clean(html).slice(0,250)))state='Juurdepääs piiratud'
 else if(trip){
 const day=today(),details=await collect(html,src,day,until(day))
 if(details.found&&!details.read&&prior?.trip?.day===day)return prior
 return {src,state:details.offers.length+' leidu',rows,hints,time:new Date().toISOString(),trip:{...details,day}}
 }
 else {({rows,hints}=parse(html,src));state=rows.length?rows.length+' leidu':hints.length?'Hinnavihjed':'Hinda ei tuvastatud'}
 }
 }catch{}
 if(trip&&prior?.trip?.day===today())return prior
 return {src,state,rows,hints,time:new Date().toISOString()}
}
async function save(id:string,data:any){
 const body=JSON.stringify(data)
 await getDb().insert(checks).values({id,body}).onConflictDoUpdate({target:checks.id,set:{body}})
}
async function refresh(req:Request){
 if(req.headers.get('x-sync')!=='1')return new Response('',{status:403})
 const b=new URL(req.url).searchParams.get('batch')
 if(b==='extra'){
 const expected=(env as unknown as {EXTRA_KEY?:string}).EXTRA_KEY
 const supplied=req.headers.get('x-extra-key')
 if(!expected||!supplied||supplied!==expected)return new Response('',{status:403})
 if(req.headers.get('x-check-only')==='1')return new Response(null,{status:204})
 const rows=await req.json() as any[]
 if(!Array.isArray(rows)||rows.length>2500||!rows.every(x=>x&&['TLL','RIX','TAY'].includes(x.o)&&/^[A-Z]{3}$/.test(x.c)&&typeof x.city==='string'&&typeof x.air==='string'&&Number.isInteger(x.src)&&sources[x.src]&&typeof x.p==='number'&&x.p>0&&/^20\d\d-\d\d-\d\d$/.test(x.d)&&x.d>=today()&&x.d<=until(today())&&(!x.r||x.r>x.d&&/^20\d\d-\d\d-\d\d$/.test(x.r))&&(x.seats==null||Number.isInteger(x.seats)&&x.seats>=0&&x.seats<1000)))return new Response('',{status:400})
 await save('extra',[{src:-1,rows:rows.map(x=>({...x,seen:today()})),time:new Date().toISOString()}])
 return Response.json({count:rows.length})
 }
 if(!b||!/^(0|[1-9]\d?)$/.test(b)||+b*9>=sources.length)return new Response('',{status:400})
 // Only server-defined sources can be refreshed. Coalesce concurrent visitors.
 const now=Date.now(),stamp=String(now)
 const lock=await getDb().insert(checks).values({id:'lock-'+b,body:stamp})
 .onConflictDoUpdate({target:checks.id,set:{body:stamp},setWhere:sql`cast(${checks.body} as integer) < ${now-60000}`}).returning({id:checks.id})
 if(!lock.length){
 const [cached]=await getDb().select().from(checks).where(eq(checks.id,b))
 return Response.json(cached?JSON.parse(cached.body):[])
 }

 const [previous]=await getDb().select().from(checks).where(eq(checks.id,b))
 const old=previous?JSON.parse(previous.body):[]
 const data=await Promise.all(sources.slice(+b*9,+b*9+9).map((_,i)=>scan(+b*9+i,old.find((v:{src:number})=>v.src===+b*9+i))))
 if(previous){
 for(const x of data)if(!x.rows.length){
 const cached=old.find((s:{src:number})=>s.src===x.src)?.rows||[]
 x.rows=cached.filter((r:{seen:string,d:string})=>Date.parse(today())-Date.parse(r.seen)<=3*86400000&&r.d>=today())
 if(x.rows.length)x.state+=' · varasem hind'
 }
 }
 await save(b,data)
 return Response.json(data)
}
const cors=(req:Request)=>({'Vary':'Origin','Access-Control-Allow-Origin':req.headers.get('origin')==='https://lennuleid.pages.dev'?'https://lennuleid.pages.dev':'https://jormaprn.github.io','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'x-sync, content-type','Access-Control-Max-Age':'3600'})
export function OPTIONS(req:Request){return new Response(null,{status:204,headers:cors(req)})}
export async function POST(req:Request){
 const res=await refresh(req)
 if(new URL(req.url).searchParams.get('batch')!=='extra')Object.entries(cors(req)).forEach(([k,v])=>res.headers.set(k,v))
 return res
}
export async function GET(req:Request){
 const params=new URL(req.url).searchParams
 if(params.has('schedule')){
  const o=params.get('o')||'',c=params.get('c')||'',d=params.get('d')||''
  const home=['TLL','RIX','TAY']
  if(!/^[A-Z]{3}$/.test(o)||!/^[A-Z]{3}$/.test(c)||!airports[o]||!airports[c]||(!home.includes(o)&&!home.includes(c))||!/^20\d\d-\d\d-\d\d$/.test(d)||d<today()||d>until(today()))return new Response(null,{status:400})
  const times=await ryanair(o,c,d)
  return Response.json(times,{headers:{...cors(req),'Cache-Control':times.length?'public, max-age=3600':'no-store'}})
 }
 const status=(await getDb().select().from(checks)).filter(x=>!x.id.startsWith('lock-')).flatMap(x=>JSON.parse(x.body))
 const rows=status.flatMap(s=>s.rows.map((x:Record<string,unknown>)=>({...x,checked:s.time,seats:s.state?.includes('varasem hind')||Date.now()-Date.parse(s.time)>3600000?undefined:x.seats})))
 const day=today(),last=until(day)
 const current=rows.filter(x=>x.d>=day&&x.d<=last&&Date.parse(day)-Date.parse(x.seen)<=3*86400000)
 const live=new Set(current.map(y=>y.src));current.push(...seed.filter(x=>!live.has(x.src)))
 const offers=status.flatMap(s=>s.trip?.day===day?s.trip.offers:[]).map(x=>({...x,location:airports[x.c]}))
 return Response.json({offers,sources,last,rows:current.filter(x=>x.d>=day&&x.d<=last&&Date.parse(day)-Date.parse(x.seen)<=3*86400000&&x.seats!==0).map(x=>({...x,...lookup(x),location:airports[x.c]})),status:status.filter(s=>s.src>=0).sort((a,b)=>a.src-b.src),today:day},{headers:{...cors(req),'Cache-Control':'no-store'}})
}
