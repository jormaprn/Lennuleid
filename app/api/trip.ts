const origins:Record<string,string>={Tallinn:'TLL',Riia:'RIX',Tartu:'TAY',TLL:'TLL',RIX:'RIX',TAY:'TAY'}
const places:Record<string,string>={
 Dublin:'DUB',Krabi:'KBV',Podgorica:'TGD',Marrakech:'RAK',Fuerteventura:'FUE','London (Stansted)':'STN','London (Gatwick)':'LGW',London:'LON',Antalya:'AYT',Bangkok:'BKK',Phuket:'HKT',Reykjavík:'KEF',Reykjavik:'KEF',Keflavik:'KEF',Malaga:'AGP',Málaga:'AGP',Alicante:'ALC',Barcelona:'BCN',Madrid:'MAD',Valencia:'VLC',Porto:'OPO',Lissabon:'LIS',Faro:'FAO',Funchal:'FNC',Madeira:'FNC','Gran Canaria':'LPA',Lanzarote:'ACE',Malta:'MLA',Nice:'NCE',Pariis:'PAR',Milano:'MIL',Rooma:'ROM',Napoli:'NAP',Bari:'BRI',Pisa:'PSA',Catania:'CTA',Palermo:'PMO',Veneetsia:'VCE',Viin:'VIE',Praha:'PRG',Budapest:'BUD',Berliin:'BER',Amsterdam:'AMS',Kopenhaagen:'CPH',Oslo:'OSL',Stockholm:'STO',Helsingi:'HEL',Varssavi:'WAW',Gdansk:'GDN',Krakow:'KRK',Split:'SPU',Dubrovnik:'DBV',Tivat:'TIV',Tirana:'TIA',Ateena:'ATH',Rhodos:'RHO',Korfu:'CFU',Larnaca:'LCA',Paphos:'PFO',Istanbul:'IST',Dubai:'DXB','Abu Dhabi':'AUH',Hurghada:'HRG',Sharm:'SSH',Kairo:'CAI',Agadir:'AGA',Tbilisi:'TBS',Kutaisi:'KUT',Jerevan:'EVN',Bakuu:'GYD',Tokyo:'TYO',Osaka:'KIX',Soul:'ICN',Singapur:'SIN','Kuala Lumpur':'KUL',Bali:'DPS',Denpasar:'DPS',Colombo:'CMB',Malé:'MLE',Male:'MLE',Mauritius:'MRU',Sansibar:'ZNZ',Kaplinn:'CPT',Miami:'MIA','New York':'NYC','Los Angeles':'LAX',Toronto:'YTO',Cancun:'CUN',Hanoi:'HAN',Delhi:'DEL',Peking:'PEK',Shanghai:'SHA',Taipei:'TPE',Manila:'MNL',Sydney:'SYD',Perth:'PER'
}
const carriers=/\b(airBaltic|Ryanair|Finnair|LOT|SAS|Norwegian|Wizz Air|Lufthansa|Turkish Airlines|Qatar Airways|Air France|KLM|Swiss|Austrian Airlines|British Airways|Icelandair|Pegasus|Eurowings|easyJet|Emirates|Etihad Airways|Air China|Aegean Airlines|TAP Air Portugal|Transavia|SunExpress|flydubai|Brussels Airlines|Discover Airlines)\b/gi
function plain(s:string){return s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&(?:euro|#8364);/gi,'€').replace(/&(?:[nm]dash|#821[12]);|[–—−]/gi,'-').replace(/\s+/g,' ').trim()}
function iso(y:number,m:number,d:number){
 const value=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
 return new Date(Date.UTC(y,m-1,d)).toISOString().startsWith(value+'T')?value:''
}
export function extract(html:string,src:number,day:string,last:string){
 const text=plain(html).split(/Teavita mind|Vaata ka teisi pakkumisi|Kommentaarid \(/i)[0]
 if(/pakkumine (?:on )?(?:aegunud|lõppenud)|välja müüdud/i.test(text))return []
 const routes=[...text.matchAll(/\b(Tallinn|Riia|Tartu|TLL|RIX|TAY)\s*-\s*([^<>€\d-]{2,45}?)\s*-\s*\1\s*[:,]?\s*(alates |al )?(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|EUR)/g)]
 const out=[]
 for(const [i,m] of routes.entries()){
  const city=m[2].trim(),c=Object.hasOwn(places,city)?places[city]:/^[A-Z]{3}$/.test(city)?city:''
  const o=origins[m[1]],p=Number(m[4].replace(',','.'))
  if(!c||o===c||!p)continue
  const body=text.slice(m.index!+m[0].length,routes[i+1]?.index).slice(0,4500)
  const airlines=[...new Set(text.slice(0,m.index).match(carriers)||[])]
  if(!airlines.length)continue
  const air=airlines.slice(0,3).join(' / ')
  const dates:{d:string,r:string}[]=[]
  for(const a of body.matchAll(/(?:^|[^\d.])(\d{1,2})\.(\d{1,2})(?:\.(20\d\d))?\.?\s*-\s*(\d{1,2})\.(\d{1,2})(?:\.(20\d\d))?\.?(?!\d)/g)){
   const cross=+a[5]<+a[2]?1:0
   let y=a[3]?+a[3]:a[6]?+a[6]-cross:+day.slice(0,4)
   if(!a[3]&&!a[6]&&+a[2]<+day.slice(5,7)&&(+day.slice(5,7)>=9&&+a[2]<=6||body.includes(String(y+1))))y++
   const d=iso(y,+a[2],+a[1]),r=iso(a[6]?+a[6]:y+cross,+a[5],+a[4])
   if(!d||!r||d<day||d>last||r<=d||Date.parse(r)-Date.parse(d)>120*86400000||dates.some(v=>v.d===d&&v.r===r))continue
   dates.push({d,r})
  }
  if(dates.length)out.push({o,c,city,p,air,src,seen:day,dates})
 }
 return out
}
export function links(html:string,src:number){
 const found=new Set<string>()
 for(const m of html.matchAll(/<a\b[^>]*?\shref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  try{
   const url=new URL(m[1],'https://trip.ee/')
   if(url.origin!=='https://trip.ee'||url.username||url.password)continue
   const label=plain(m[2])
   if(src===0?!/^\/odavad-lennupiletid\/[\w-]+\/?$/.test(url.pathname):!/^\/foorum\/[\w-]+\/[\w-]+\/?$/.test(url.pathname))continue
   if(!/tallinn|riia|tartu|TLL|RIX|TAY/i.test(label+' '+url.pathname)||!/lennu|lenda|pilet|€|EUR/i.test(label+' '+url.pathname))continue
   found.add(url.origin+url.pathname)
  }catch{}
 }
 return [...found]
}
async function load(url:string,signal:AbortSignal){
 try{
  const res=await fetch(url,{redirect:'error',signal,headers:{Accept:'text/html'}})
  if(!res.ok||!res.body){await res.body?.cancel();return ''}
  const reader=res.body.getReader(),dec=new TextDecoder()
  let s=''
  while(s.length<1000000){const {done,value}=await reader.read();if(done)break;s+=dec.decode(value,{stream:true})}
  await reader.cancel()
  return s
 }catch{return ''}
}
export async function collect(html:string,src:number,day:string,last:string){
 const signal=AbortSignal.timeout(14500)
 const pages=[html]
 if(src===0)for(const page of [2,3]){
  if(!pages.at(-1)?.includes('page='+page))break
  pages.push(await load('https://trip.ee/odavad-lennupiletid?filter=&page='+page,signal))
 }
 const urls=[...new Set(pages.flatMap(s=>links(s,src)))].slice(0,src===0?32:4)
 const offers=[]
 let read=0
 for(let i=0;i<urls.length&&!signal.aborted;i+=3){
  const articles=await Promise.all(urls.slice(i,i+3).map(u=>load(u,signal)))
  for(const article of articles)if(article){read++;offers.push(...extract(article,src,day,last))}
 }
 return {offers,read,found:urls.length,pages:pages.filter(Boolean).length}
}
