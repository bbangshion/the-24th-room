import type {Objekt, MemberId} from '../../data/model'
const day=86400000
export function turn(date:string){
 const n=(Date.parse(date)-Date.UTC(2026,11,23))/day
 return {member:('S'+String(((n%24+24)%24)+1).padStart(2,'0')) as MemberId,cycle:Math.floor(n/24)}
}
function rank(key:string){
 let n=2166136261
 for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619)
 return n>>>0
}
// Interleave seasons, keeping catalogue ordering independent of the feed's current sort.
export function selection(rows:Objekt[],cycle:number){
 const buckets=new Map<string,Objekt[]>()
 const used=new Set<string>()
 for(const item of rows){
   if(used.has(item.id))continue
   used.add(item.id)
   const q=buckets.get(item.season)??[]
   q.push(item);buckets.set(item.season,q)
 }
 const groups=[...buckets.keys()].sort((a,b)=>rank(a+rows[0]?.members[0])-rank(b+rows[0]?.members[0])).map(k=>buckets.get(k)!.sort((a,b)=>rank(a.id)-rank(b.id)||(a.id<b.id?-1:1)))
 const result:Objekt[]=[]
 for(let i=0;result.length<used.size;i++)for(const group of groups)if(group[i])result.push(group[i])
 const count=result.length
 return Array.from({length:Math.min(3,count)},(_,i)=>result[(((cycle*3+i)%count)+count)%count])
}
