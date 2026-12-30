// Parse the entire amount. Never accept a numeric prefix of a broken fare.
export function euro(input, requireCurrency=false){
 if(typeof input!=='string'||input.length>96)return NaN
 let s=input.replace(/&(?:nbsp|thinsp|nnbsp|#(?:160|8239|8201)|#x(?:a0|202f|2009));/gi,' ')
   .replace(/&(?:euro|#8364|#x20ac);/gi,'€').trim().replace(/^(?:from|alates|ab)\s+/i,'')
 const amount=s.replace(/^(?:€|EUR)\s*|\s*(?:€|EUR)$/i,'')
 if(requireCurrency&&amount===s)return NaN
 const m=amount.match(/^((?:[1-9]\d{0,2}([ ,.\u00a0\u202f\u2009])\d{3}(?:\2\d{3})*|\d+))(?:([,.])(\d{1,2}))?$/)
 if(!m||m[2]&&m[2]===m[3])return NaN
 const p=Number(m[1].replace(/\D/g,'')+'.'+(m[4]||'00'))
 return validPrice(p)?p:NaN
}
export function validPrice(p){
 return Number.isFinite(p)&&p>0&&Number.isSafeInteger(Math.round(p*100))&&Math.round(p*100)/100===p
}
export function validDate(d){
 return typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
}
export function validFare(x){
 return x&&validPrice(x.p)&&validDate(x.d)&&(!x.r||validDate(x.r)&&x.r>x.d)&&x.o!==x.c&&x.seats!==0&&
  (x.rawPrice!=null?euro(x.rawPrice,true)===x.p:x.p>=10)
}
