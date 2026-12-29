import {env} from 'cloudflare:workers'
import {gte} from 'drizzle-orm'
import {getDb} from '../../db'
import {traffic} from '../../db/schema'
import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth'
import './stats.css'

export const dynamic='force-dynamic'
export const metadata={title:'FlyTreasure · Külastusstatistika',robots:{index:false,follow:false}}
const iso=(d:Date)=>d.toISOString().slice(0,10)
const short=(day:string)=>day.slice(5).split('-').reverse().join('.')
const sources:Record<string,string>={direct:'Otsene või teadmata',google:'Google',social:'Sotsiaalmeedia',other:'Muud veebilehed'}
export default async function Admin({searchParams}:{searchParams:Promise<{days?:string}>}){
 const user=await getChatGPTUser()
 const owner=(env as {ADMIN_EMAIL?:string}).ADMIN_EMAIL?.trim().toLowerCase()
 if(!user||!owner||user.email.toLowerCase()!==owner)return <main className="stats"><section>
 <h1>FlyTreasure · Admin</h1>
 <p>{user?'Sellel kontol pole vaatamisõigust.':'Statistikat näeb ainult lehe haldaja.'}</p>
 <a className="pill" href={user?chatGPTSignOutPath('/admin'):chatGPTSignInPath('/admin')} target="_top">{user?'Logi välja':'Logi sisse ChatGPT kontoga'}</a> <a href="/">Tagasi lendude juurde</a>
 </section></main>
 const n=Number((await searchParams).days)
 const days=[7,30,90].includes(n)?n:7
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'})
 const dates=Array.from({length:days},(_,i)=>iso(new Date(Date.parse(today)-(days-1-i)*86400000)))
 const rows=await getDb().select().from(traffic).where(gte(traffic.day,dates[0]))
 const count=(ev:string,date?:string)=>rows.reduce((sum,r)=>sum+(r.event===ev&&(!date||r.day===date)?r.count:0),0)
 const values=dates.map(d=>count('view',d)),max=Math.max(1,...values)
 function ranking(ev:string,title:string){
  const totals=new Map<string,number>()
  for(const r of rows)if(r.event===ev)totals.set(r.label,(totals.get(r.label)||0)+r.count)
  const list=Array.from(totals).sort((a,b)=>b[1]-a[1]).slice(0,8)
  return <section><h2>{title}</h2>{!list.length&&<p>Valitud perioodil pole veel andmeid.</p>}
  {list.map(([name,value])=><div className="statLine" key={name}><span>{sources[name]||name.replace('-',' → ')}</span><b>{value}</b><div style={{width:100*value/list[0][1]+'%'}}/></div>)}</section>
 }
 return <main className="stats">
 <div className="statNav"><a href="/">← FlyTreasure</a><a href={chatGPTSignOutPath('/admin')} target="_top">Logi välja</a></div>
 <h1>Külastusstatistika</h1>
 <div className="statNav"><span>{short(dates[0])} – {short(today)} · Eesti aeg</span><div>{[7,30,90].map(d=><a key={d} className={d===days?'pill':''} href={'/admin?days='+d}>{d} päeva</a>)}</div></div>
 <div className="statCards">{[['view','Lehevaatamised'],['open','Avatud pakkumised'],['save','Salvestamised'],['buy','Klikid müüja lehele']].map(([key,title])=><section key={key}>{title}<b>{count(key)}</b>Täna {count(key,today)}</section>)}</div>
 <section><h2>Lehevaatamised päeviti</h2>
 {max===1&&!count('view')?<p>Graafik ilmub pärast esimest lehevaatamist.</p>:<div className="bars">{dates.map((d,i)=><div key={d} title={short(d)+' · '+values[i]} style={{height:Math.max(1,values[i]*100/max)+'%'}}>{days===7&&<span>{values[i]}</span>}</div>)}</div>}
 <div className="statNav"><span>{short(dates[0])}</span><span>{short(today)}</span></div></section>
 <div className="statLists">{ranking('open','Enim avatud lennuliinid')}{ranking('view','Kust lehele jõuti')}{ranking('buy','Klikid müüja lehele liinide kaupa')}{ranking('save','Enim salvestatud liinid')}</div>
 <p>Iga lehe laadimine läheb arvesse eraldi. Müüja lehele suundumine ei kinnita pileti ostu. Loendurid ei erista inimesi ega salvesta külastajate isikuandmeid.</p>
 </main>
}
