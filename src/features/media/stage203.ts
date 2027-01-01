import type {BroadcastCut,MemberId,Video} from '../../data/model.ts'
export type Clip203=Video & {date:string;broadcast:BroadcastCut}
type ShowKey={date:string;show:string;song:string}
export type Follow203=ShowKey & {seen:string[]}
export const stageKey=({date,show,song}:ShowKey)=>JSON.stringify([date,show,song])
const keyOf=(v:Clip203)=>stageKey({date:v.date,show:v.broadcast.show,song:v.broadcast.song})
const ids=(v:Clip203)=>[v.id,...v.alternateIds??[]]

export function readFollows203(value:unknown):Follow203[]{
  if(!Array.isArray(value))return []
  const rows=new Map<string,Follow203>()
  for(const f of value){
    if(!f||typeof f.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(f.date)||
       typeof f.show!=='string'||!f.show||f.show.length>72||typeof f.song!=='string'||!f.song||f.song.length>120||
       !Array.isArray(f.seen)||!f.seen.every((v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(v)))continue
    const {date,show,song,seen}=f
    rows.set(stageKey(f),{date,show,song,seen:[...new Set<string>(seen)]})
  }
  return [...rows.values()]
}

// Always index the complete broadcast feed, never the filtered page.
export function groupClips203(clips:Clip203[]){
  const groups=new Map<string,Clip203[]>()
  const claimed=new Set<string>()
  for(const clip of clips){
    if(clip.unavailable||claimed.has(clip.id))continue
    claimed.add(clip.id)
    const k=keyOf(clip)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k)!.push(clip)
  }
  return groups
}

export function acknowledge203(f:Follow203,clips:Clip203[]):Follow203{
  // A temporarily absent clip remains acknowledged if it comes back.
  const seen=new Set(f.seen)
  for(const v of clips)if(!v.unavailable&&keyOf(v)===stageKey(f))for(const id of ids(v))seen.add(id)
  return {...f,seen:[...seen]}
}

export function stageUpdates203(follows:Follow203[],groups:Map<string,Clip203[]>,favorites:MemberId[]){
  const starred=(v:Clip203)=>v.broadcast.cut==='focus'&&favorites.includes(v.members[0])
  return follows.map(entry=>{
    const k=stageKey(entry),clips=groups.get(k)??[],seen=new Set(entry.seen)
    const fresh=clips.filter(v=>!ids(v).some(id=>seen.has(id))).sort((a,b)=>
      Number(starred(b))-Number(starred(a))||a.id.localeCompare(b.id))
    return {entry,k,clips,fresh,priority:fresh.some(starred)?2:fresh.length?1:0}
  }).sort((a,b)=>b.priority-a.priority)
}
