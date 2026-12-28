type Rate={c:number[],h:number[],kg:number,link?:string}
const rates:Record<string,Rate>={
 Ryanair:{c:[12.49,36],h:[21.49,59.99],kg:20,link:'https://www.ryanair.com/content/ryanair/gb/en/useful-info/help-centre/fees.tab-content.html'},
 Norwegian:{c:[16.9,31.9],h:[20.9,45.9],kg:23,link:'https://www.norwegian.com/en/Booking/Booking-information/optional-service-charges/'},
 'Wizz Air':{c:[10,60],h:[10,125],kg:20},
 airBaltic:{c:[0,35],h:[25,65],kg:23},
 Pegasus:{c:[0,30],h:[20,60],kg:20},
 LOT:{c:[0,0],h:[25,65],kg:23},
 'Turkish Airlines':{c:[0,0],h:[0,65],kg:23},
 Lufthansa:{c:[0,30],h:[25,65],kg:23},
 SWISS:{c:[0,30],h:[25,65],kg:23}
}
export function luggage(x:{air:string,c:string,r?:string},people:number,mode:string){
 const north='HEL ARN GOT CPH OSL RVN KTT TMP BLL TLL TAY RIX VNO SVG BGO TRD UME OUL'.split(' ').includes(x.c)
 const rate:Rate=x.air==='Finnair'?{c:north?[12,25]:[16,30],h:north?[27,50]:[32,55],kg:23,link:'https://www.finnair.com/at-en/baggage-on-finnair-flights/extra-baggage-fees'}:rates[x.air]||{c:[0,40],h:[20,75],kg:20}
 const count=x.r?2:1
 function cost(pair:number[],pieces:number){
 const lo=Math.round(pair[0]*100)*pieces*count,hi=Math.round(pair[1]*100)*pieces*count
 return {lo:lo/100,hi:hi/100,mid:Math.round((lo+hi)/2)/100}
 }
 const cabin=cost(rate.c,people),hold=cost(rate.h,1)
 const fee=(mode==='c'||mode==='both'?cabin.mid:0)+(mode==='h'||mode==='both'?hold.mid:0)
 return {cabin,hold,fee,count,rate}
}
