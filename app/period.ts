export function until(day:string){
 const d=new Date(day+'T00:00:00Z'),month=d.getUTCMonth()
 d.setUTCFullYear(d.getUTCFullYear()+1)
 if(d.getUTCMonth()!==month)d.setUTCDate(0)
 return d.toISOString().slice(0,10)
}
export function months(day:string,last:string,locale='et-EE'){
 if(!day||!last)return []
 const first=new Date(day.slice(0,7)+'-01T00:00:00Z')
 const a=[]
 while(first.toISOString().slice(0,10)<=last){
 const d=first.toISOString().slice(0,10), label=first.toLocaleDateString(locale,{month:'short',year:'numeric',timeZone:'UTC'})
 first.setUTCMonth(first.getUTCMonth()+1)
 const end=new Date(+first-86400000).toISOString().slice(0,10)
 a.push({key:d.slice(0,7),label,from:d<day?day:d,to:end>last?last:end})
 }
 return a
}
