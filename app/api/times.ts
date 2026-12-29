import timetable from './timetable.json'
// Direct services only. airBaltic monthly timetables (Dec 2026, Jan 2027)
// and Ryanair timtbl/3 route schedules retrieved 2026-12-29.
// Never extend a published service to another date or associate it with a price.
const schedules:Record<string,string[]> = timetable
type Route={o:string,c:string,d:string,r?:string,air:string}
export function lookup(x:Route){
 const airline=x.air==='airBaltic'?'BT':x.air==='Ryanair'?'FR':''
 if(!airline)return {}
 return {outTimes:schedules[airline+x.o+x.c+x.d],backTimes:x.r?schedules[airline+x.c+x.o+x.r]:undefined}
}

type Service={departureTime:string,arrivalTime:string,carrierCode:string,number:string}
export async function ryanair(from:string,to:string,date:string){
 const [year,month,day]=date.split('-').map(Number)
 const url='https://services-api.ryanair.com/timtbl/3/schedules/'+from+'/'+to+'/years/'+year+'/months/'+month
 try{
  const res=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(4500)})
  if(!res.ok)return []
  const data=await res.json() as {month:number,days:{day:number,flights:Service[]}[]}
  if(data.month!==month)return []
  const valid=/^(?:[01]\d|2[0-3]):[0-5]\d$/
  return (data.days.find(x=>x.day===day)?.flights||[]).filter(f=>valid.test(f.departureTime)&&valid.test(f.arrivalTime)&&/^[A-Z0-9]{2}\d{1,5}$/.test(f.carrierCode+f.number))
   .map(f=>f.departureTime+'–'+f.arrivalTime+(f.departureTime>'17:00'&&f.arrivalTime<'06:00'?'+1':'')+' '+f.carrierCode+f.number).sort()
 }catch{return []}
}
