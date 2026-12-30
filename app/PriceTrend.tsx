'use client'
import {useEffect,useState} from 'react'
type Point=[number,number]
type Flight={o:string,c:string,d:string,r?:string,air:string,p:number,checked?:string}
export default function PriceTrend({fare,api,en}:{fare:Flight,api:string,en:boolean}){
 const {o,c,d,r,air,checked,p}=fare
 const [history,set]=useState<Point[]>([]),[status,state]=useState('loading')
 const [focus,choose]=useState<number>()
 useEffect(()=>{
  const controller=new AbortController()
  fetch(api+'?'+new URLSearchParams({history:'1',o,c,d,r:r||'',air}),{signal:controller.signal})
   .then(res=>{if(!res.ok)throw Error();return res.json()})
   .then(rows=>{if(!Array.isArray(rows))throw Error();set(rows);state('ok')})
   .catch(()=>{if(!controller.signal.aborted)state('error')})
  return()=>controller.abort()
 },[o,c,d,r,air,api])
 const locale=en?'en-GB':'et-EE'
 const money=(v:number)=>v.toLocaleString(locale,{style:'currency',currency:'EUR',minimumFractionDigits:v%1?2:0})
 const time=(v:number)=>new Date(v).toLocaleString(locale,{timeZone:'Europe/Tallinn',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
 const hours=new Map<number,Point>()
 for(const item of history)hours.set(Math.floor(item[0]/3600000),item)
 if(checked&&Date.parse(checked)>Date.now()-30*86400000){
  const t=Date.parse(checked),h=Math.floor(t/3600000)
  if((hours.get(h)?.[0]||0)<t)hours.set(h,[t,p])
 }
 const points=[...hours.values()].sort((a,b)=>a[0]-b[0])
 const last=points.length-1,idx=Math.min(focus??last,last)
 const prices=points.map(a=>a[1]),min=Math.min(...prices),max=Math.max(...prices)
 const delta=last>0?prices[last]-prices[0]:0
 const x=(i:number)=>last?9+302*(points[i][0]-points[0][0])/(points[last][0]-points[0][0]):160
 const y=(i:number)=>max===min?42:74-64*(prices[i]-min)/(max-min)
 const label=en?'Price history':'Hinnaajalugu'
 return <div style={{margin:'16px 0',padding:14,border:'1px solid #879ab64d',borderRadius:14,background:'#548dff09'}}>
 <div style={{display:'flex',justifyContent:'space-between',gap:6}}><b>{label}</b>{last>0&&<b style={{color:delta>0?'#d97732':'#13987d'}}>{delta>0?'+':''}{money(delta)}</b>}</div>
 <small>{en?'30 days · per passenger, no extras':'30 päeva · reisija kohta, lisadeta'}</small>
 {status==='error'?<p>{en?'History unavailable':'Ajalugu ei õnnestunud laadida'}</p>:status==='loading'?<p>{en?'Loading…':'Laadin…'}</p>:last<0?<p>{en?'No observations yet':'Vaatlusi veel pole'}</p>:<>
 <svg style={{display:'block',width:'100%',touchAction:'pan-y'}} viewBox="0 0 320 84" role="img" aria-label={label} onPointerMove={e=>{const box=e.currentTarget.getBoundingClientRect(),at=(e.clientX-box.left)*320/box.width;choose(points.reduce((best,_,i)=>Math.abs(x(i)-at)<Math.abs(x(best)-at)?i:best,0))}} onPointerLeave={()=>choose(undefined)}>
 {[10,42,74].map(v=><path key={v} d={'M9 '+v+'H311'} stroke="currentColor" opacity=".14" strokeDasharray="3 4"/>)}
 {last>0&&<polyline points={points.map((_,i)=>x(i)+','+y(i)).join(' ')} fill="none" stroke="#4387f7" strokeWidth="2.5" strokeLinejoin="round"/>}
 <path d={'M'+x(idx)+' 8V77'} stroke="#4387f7" opacity=".5"/>
 <circle cx={x(idx)} cy={y(idx)} r="5" stroke="white" strokeWidth="2" fill="#1763d9"/></svg>
 <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}><span>{time(points[idx][0])}</span><b>{money(prices[idx])}</b></div>
 {last>0?<><input aria-label={label} style={{width:'100%',accentColor:'#1763d9'}} type="range" min="0" max={last} value={idx} onChange={e=>choose(+e.target.value)}/><small>{en?'Low':'Madalaim'} {money(min)} · {en?'High':'Kõrgeim'} {money(max)}</small></>:<small>{en?'The next hourly observation will start the line.':'Joon ilmub järgmise tunni vaatlusega.'}</small>}
 </>}
 </div>
}
