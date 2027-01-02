import type {PulseShow} from '../../data/archivePulse.ts'

type Snapshot={at:number;shows:PulseShow[]}
type Timeline={upcoming?:number;live?:number;ended?:number}
export type Trace2041=Map<string,Timeline>
export type Row2041={show:PulseShow;times:Timeline;waiting:boolean}
const minute=60_000
const priority={live:0,upcoming:1,ended:2}

// An omitted ID is not a confirmed end. Keep its timeline only in this mounted view,
// never its actionable card. Do not merge by title or infer a start from the clock.
export function broadcasts2041(music:Snapshot|undefined,now:number,brief:boolean,previous:Trace2041){
 const age=music?now-music.at:Infinity
 const fresh=age>=0&&age<2*minute
 const rows:Row2041[]=[]
 const history:Trace2041=new Map()
 for(const [key,t] of previous){
  if((t.ended??t.live??t.upcoming??0)>now-6*3600000)history.set(key,t)
 }
 if(!music||age<0)return {rows,history,fresh}
 const seen=new Map<string,PulseShow>(),conflict=new Set<string>()
 for(const s of music.shows){
  const prev=seen.get(s.id)
  if(prev&&(prev.state!==s.state||prev.time!==s.time||prev.viewers!==s.viewers))conflict.add(s.id)
  seen.set(s.id,s)
 }
 for(const s of seen.values()){
  if(conflict.has(s.id)||s.time<=0||s.state!=='upcoming'&&s.time>music.at)continue
  const prior=history.get(s.id)??{}
  if(prior.ended!==undefined&&s.state!=='ended'||prior.live!==undefined&&s.state==='upcoming')continue
  if(prior.live!==undefined&&s.state==='ended'&&s.time<prior.live)continue
  const times={...prior,[s.state]:s.time}
  history.delete(s.id)
  history.set(s.id,times)
  const visible=s.state==='live'?fresh:s.state==='ended'?
    s.time>now-(brief?30:360)*minute&&(!brief||fresh):
    s.time>=now-30*minute&&age<180*minute
  if(visible)rows.push({show:s,times,waiting:s.state==='upcoming'&&now>=s.time})
 }
 while(history.size>64)history.delete(history.keys().next().value!)
 rows.sort(({show:a},{show:b})=>priority[a.state]-priority[b.state]||(a.state==='ended'?b.time-a.time:a.time-b.time))
 return {rows:rows.slice(0,brief?1:4),history,fresh}
}

type Candidate={id:string;official:boolean;unavailable?:boolean}
export function replay2041(show:PulseShow,items:readonly Candidate[],current:boolean){
 if(show.state!=='ended'||!current)return 'unconfirmed'
 const matches=items.filter(v=>v.id===show.id)
 if(matches.some(v=>v.unavailable))return 'unavailable'
 return matches.length===1&&matches[0].official?'archive':'unconfirmed'
}
