'use client'
import {useEffect,useRef,useState} from 'react'
import {Globe2,ChevronDown,LocateFixed,Minus,Plus,X} from 'lucide-react'
type Flight={location?:[string,number,number],amount:number}
type Props={fares:Flight[],selected:string,choose:(c:string)=>void,en:boolean,cash:(p:number)=>string,estimate:boolean}
type Spot={code:string,x:number,y:number,count:number,amount:number,name:string}
let geography:Promise<string[][]>|undefined
export default function FlightMap({fares,selected,choose,en,cash,estimate}:Props){
 const [earth,load]=useState<string[][]>([]),[width,W]=useState(780),[open,show]=useState(true)
 useEffect(()=>{if(window.matchMedia("(max-width:820px)").matches)show(false)},[])
 const [camera,move]=useState<number[]|null>(null)
 const frame=useRef<HTMLDivElement>(null)
 const drag=useRef<number[]>([])
 const names=new Intl.DisplayNames([en?'en':'et'],{type:'region'})
 const perCountry=new Map<string,Spot>()
 for(const f of fares){
  if(!f.location)continue
  const [code,x,y]=f.location, prev=perCountry.get(code)
  if(prev&&prev.amount<=f.amount){prev.count++;continue}
  perCountry.set(code,{code,x,y,name:names.of(code)||code,count:(prev?.count||0)+1,amount:f.amount})
 }
 const spots=Array.from(perCountry.values()).sort((a,b)=>a.amount-b.amount)
 const signature=spots.map(s=>s.code+s.x+s.y).sort().join(',')
 useEffect(()=>{move(null)},[signature])
 useEffect(()=>{
  if(!frame.current||!open)return
  const observer=new ResizeObserver(([e])=>W(Math.max(220,Math.round(e.contentRect.width))))
  observer.observe(frame.current)
  if(!geography)geography=fetch('./earth.json').then(r=>r.json() as Promise<string[][]>)
  geography.then(load).catch(()=>{geography=undefined;load([])})
  return ()=>observer.disconnect()
 },[open,!!spots.length])
 if(!spots.length)return null
 const h=width<500?315:355
 const xs=spots.map(s=>s.x),ys=spots.map(s=>s.y)
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
 const world=Math.min(width/1800,h/970)
 const [cx,cy,z]=camera||[(left+right)/2,(top+bottom)/2,Math.min(3.2,(width-114)/Math.max(1,right-left),(h-88)/Math.max(1,bottom-top))]
 const px=width/2-cx*z,py=h/2-cy*z
 const pins:{x:number,y:number,l:number,t:number,s:Spot}[]=[]
 for(const s of spots){
  const x=s.x*z+px,y=s.y*z+py
  if(x<0||x>width||y<0||y>h)continue
  let best=Infinity,l=0,t=0
  for(let dy=-h;dy<h;dy+=8)for(let dx=-width;dx<width;dx+=12){
   const b=x+dx,a=y+dy,dist=dx*dx+(dy+18)**2
   if(dist>=best||b<34||b>width-34||a<17||a>h-17||b>width-78&&a<184)continue
   if(pins.some(p=>Math.abs(p.l-b)<66&&Math.abs(p.t-a)<33))continue
   l=b;t=a;best=dist
  }
  if(best<Infinity)pins.push({x,y,l,t,s})
 }
 const pick=(key:string)=>{choose(selected===key?'':key);if(window.matchMedia('(max-width:820px)').matches)show(false)}
 const change=(factor:number)=>move([cx,cy,Math.max(world,Math.min(z*factor,12))])
 const title=(s:Spot)=>s.name+' · '+(en?'from ':'alates ')+(estimate?'≈ ':'')+cash(s.amount)
 return <div className="atlas">
 <div className="atlasHeader"><button onClick={()=>show(!open)} aria-expanded={open}><Globe2/>{en?'Destination map':'Sihtkohtade kaart'} · {spots.length} {en?(spots.length===1?'country':'countries'):(spots.length===1?'riik':'riiki')}<ChevronDown/></button>
 {selected&&<button className="clearCountry" onClick={()=>choose('')}>{names.of(selected)} <X/></button>}</div>
 {open&&<><div className="atlasBody">
 <div className="earth" ref={frame} style={{height:h}} onPointerDown={e=>{if((e.target as Element).closest('button'))return;e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,cx,cy]}}
 onPointerMove={e=>{if(!drag.current.length||!e.currentTarget.hasPointerCapture(e.pointerId))return;const [x,y,a,b]=drag.current;move([Math.max(0,Math.min(1800,a-(e.clientX-x)/z)),Math.max(0,Math.min(1000,b-(e.clientY-y)/z)),z])}}
 onLostPointerCapture={()=>drag.current=[]}>
 <svg width={width} height={h} viewBox={'0 0 '+width+' '+h} aria-hidden="true">
 <g transform={'translate('+px+' '+py+') scale('+z+')'}>{earth.map(([code,d],i)=><path key={i} d={d} className={selected===code?'chosen':perCountry.has(code)?'available':''} vectorEffect="non-scaling-stroke"/>)}</g>
 {pins.map(({x,y,l,t,s})=><g key={s.code}><line x1={x} y1={y} x2={l} y2={t}/><circle cx={x} cy={y} r={4}/></g>)}</svg>
 {pins.map(({s,l,t})=><button key={s.code} title={title(s)} className="pin" aria-label={title(s)} style={{left:l,top:t}} aria-pressed={selected===s.code} onClick={()=>pick(s.code)}>{s.code} {Math.ceil(s.amount)}€</button>)}
 <div className="mapTools">{[[en?'World':'Maailm',<Globe2 key="w"/>,()=>move([900,485,world])],[en?'Fit destinations':'Kõik sihtkohad',<LocateFixed key="f"/>,()=>move(null)],[en?'Zoom in':'Suurenda',<Plus key="p"/>,()=>change(1.5)],[en?'Zoom out':'Vähenda',<Minus key="m"/>,()=>change(1/1.5)]] .map(([label,icon,action])=><button key={String(label)} title={String(label)} aria-label={String(label)} onClick={action as ()=>void}>{icon as React.ReactNode}</button>)}</div>
 </div>
 <div className="countries">{spots.map(s=><button key={s.code} aria-pressed={selected===s.code} onClick={()=>pick(s.code)}><span>{s.name} <small>{s.count}</small></span><b>{estimate?'≈ ':''}{cash(s.amount)}</b></button>)}</div>
 </div>
 <small className="mapNote">{en?'Select a country to filter flights. Pins show the lowest matching price rounded up to the next euro.':'Vali riik, et filtreerida lende. Märgisel on soodsaim sobiv hind ümardatuna üles täiseuroni.'} <a href="./map-licenses.txt" target="_blank" rel="noreferrer">Natural Earth · AirportsData</a></small></>}
 </div>
}
