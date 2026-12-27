import type {Objekt} from '../../data/model'
import type {WavState} from '../../app/wavState'
export type Filters={tone:string;hex:string;back:string;stock:string}
export const neutral:Filters={tone:'all',hex:'all',back:'all',stock:'all'}
export function toneOf(hex?:string){
 if(!hex||!/^#[a-f0-9]{6}$/i.test(hex))return 'unknown'
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo
 if(delta<23||hi<30)return 'gray'
 const angle=((hi===r?(g-b)/delta:hi===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360
 if(angle<14||angle>=346)return 'red'
 if(angle<42)return 'orange'
 if(angle<69)return 'yellow'
 if(angle<161)return 'green'
 if(angle<195)return 'cyan'
 if(angle<255)return 'blue'
 if(angle<298)return 'purple'
 return 'pink'
}
export function matchesCard(o:Objekt,f:Filters,w:WavState){
 if(f.back!=='all'&&Boolean(o.back)!==(f.back==='yes'))return false
 if(f.tone!=='all'&&toneOf(o.colour)!==f.tone)return false
 if(f.hex!=='all'&&o.colour?.toUpperCase()!==f.hex)return false
 if(f.stock==='missing'&&w.owned[o.id])return false
 if(f.stock==='want'&&(!w.wish[o.id]||w.owned[o.id]))return false
 if(f.stock==='extra'&&!(w.owned[o.id]&&(w.copies?.[o.id]||1)>1))return false
 return true
}
export function collectionDiff(a:string[],b:string[]){
 const x=new Set(a),y=new Set(b)
 return {onlyA:[...x].filter(id=>!y.has(id)),onlyB:[...y].filter(id=>!x.has(id)),shared:[...x].filter(id=>y.has(id))}
}
export const draftKey='wav.catalog.selection.14'
export function loadDraft(){
 try{
  const raw=JSON.parse(sessionStorage.getItem(draftKey)||'null')
  const safe=(a:unknown):string[]=>Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&/^[A-Za-z0-9:_-]{3,145}$/.test(id)))].slice(0,24):[]
  return {owned:safe(raw?.owned),wish:safe(raw?.wish)}
 }catch{return {owned:[],wish:[]}}
}
