export function seats(text:string){
 const matches=Array.from(text.matchAll(/(?:^|\s)(?:only |just |last |alles |jäänud |veel )?(\d{1,3})\s+(?:seats?|tickets?|kohta|piletit)\s+(?:left|remaining|alles|jäänud)(?=\s|[.!;,]|$)/gi))
 return matches.length===1 ? Number(matches[0][1]) : undefined
}
