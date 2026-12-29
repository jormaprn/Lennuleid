import {sql} from 'drizzle-orm'
import {getDb} from '../../db'
import {traffic} from '../../db/schema'
import airports from '../api/airports.json'

const mirrors=['https://jormaprn.github.io','https://lennuleid.pages.dev']
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Tallinn'})
export async function POST(req:Request){
 const origin=req.headers.get('origin')||''
 if(![new URL(req.url).origin,...mirrors].includes(origin))return new Response(null,{status:403})
 if(!req.headers.get('content-type')?.startsWith('text/plain')||Number(req.headers.get('content-length'))>60)return new Response(null,{status:400})
 const raw=await req.text()
 if(!/^(view:(direct|google|social|other)|(?:open|buy|save):(?:TLL|RIX|TAY)-[A-Z]{3})$/.test(raw))return new Response(null,{status:400})
 const [event,label]=raw.split(':')
 if(event!=='view'&&!Object.hasOwn(airports,label.slice(4)))return new Response(null,{status:400})
 await getDb().insert(traffic).values({day:day(),event,label,count:1})
 .onConflictDoUpdate({target:[traffic.day,traffic.event,traffic.label],set:{count:sql`${traffic.count} + 1`}})
 return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}})
}
