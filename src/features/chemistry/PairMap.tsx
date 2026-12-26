import {Face,Faces,foreground} from '../../components/Cast'
import {useMemo,useState} from 'react'
import {members} from '../../data/catalog'
import type {MemberId,Video} from '../../data/model'
import {useToday} from '../../app/dates'
import {nameFor,recordText} from '../../i18n/records'
import {VideoModal} from '../../components/Cards'
import {href} from '../../app/routes'
import {PairAlbums} from '../members/PhotoAlbums'
import {L,portrait} from '../os/common'
import './pairs.css'

const nodes=members.map(({id},i)=>{
 const theta=Math.PI*i/12
 return {id,x:50+44*Math.sin(theta),y:50-44*Math.cos(theta)}
})
const key=(a:MemberId,b:MemberId)=>a<b?a+b:b+a
function indexPairs(videos:Video[],today:string){
 const pairs=nodes.flatMap((a,i)=>nodes.slice(i+1).map(b=>({a,b,k:key(a.id,b.id),clips:[] as Video[]})))
 const lookup=new Map(pairs.map(p=>[p.k,p]))
 const seen=new Set<string>()
 for(const v of videos){
  if(v.unavailable||seen.has(v.id)||(v.date&&v.date>today))continue
  const ids=[...new Set(v.members)]
  if(ids.length<2||ids.length>=24)continue
  seen.add(v.id)
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)lookup.get(key(ids[i],ids[j]))?.clips.push(v)
 }
 for(const p of pairs)p.clips.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id))
 return {pairs,lookup}
}
type Props={videos:Video[],left:MemberId,right:MemberId,onPick:(a:MemberId,b:MemberId)=>void}
export default function PairMap({videos,left,right,onPick}:Props){
 const today=useToday()
 const [duets,onlyTwo]=useState(false)
 const {pairs,lookup}=useMemo(()=>indexPairs(duets?videos.filter(v=>v.members.length===2):videos,today),[videos,today,duets])
 const [mode,set]=useState<'all'|'focus'|'pair'>('all')
 const [playing,play]=useState<Video>()
 const ranks=nodes.filter(m=>m.id!==left).map(m=>({id:m.id,p:lookup.get(key(left,m.id))!})).sort((a,b)=>b.p.clips.length-a.p.clips.length||a.id.localeCompare(b.id))
 const top=ranks.slice(0,5).filter(r=>r.p.clips.length)
 const strong=new Set(top.map(r=>r.p.k))
 const current=lookup.get(key(left,right))
 const clips=current?.clips||[]
 const dated=clips.filter(c=>c.date)
 function pick(a:MemberId,b:MemberId){set('pair');onPick(a,b)}
 function tap(id:MemberId){
  if(mode==='focus'&&left!==id)return pick(left,id)
  if(mode==='focus'&&left===id){set('all');return}
  set('focus')
  const best=pairs.filter(p=>p.a.id===id||p.b.id===id).sort((a,b)=>b.clips.length-a.clips.length)[0]
  onPick(id,best.a.id===id?best.b.id:best.a.id)
 }
 const level=(k:string)=>mode==='all'?1:mode==='pair'?Number(current?.k===k)*3:strong.has(k)?2:0
 return <section className="pairAtlas">
 <header><h3>{L('케미 지도','Pair map','ケミマップ')}</h3><button onClick={()=>{onlyTwo(false);set('all')}}>{L('전체 연결','All pairs','すべて')} · {pairs.length}</button></header>
 <div className="duets13">{[false,true].map(x=><button key={String(x)} aria-pressed={duets===x} onClick={()=>onlyTwo(x)}>{x?L('둘만 나온 영상','Just the two','2人だけ'):L('전체 공동 출연','All appearances','共演すべて')}</button>)}</div>
 <div className="pairLayout"><div className="pairWheel">
 <svg viewBox="0 0 100 100" aria-hidden="true">
 <circle cx="50" cy="50" r="49.5" fill="none" stroke="currentColor" strokeWidth=".12"/>
 {pairs.slice().sort((a,b)=>level(a.k)-level(b.k)).map(({a,b,k})=><path fill="none" key={k} data-pair={k} data-level={level(k)} d={Math.hypot(a.x-b.x,a.y-b.y)<23?`M${a.x} ${a.y} Q${(a.x+b.x+50)/3} ${(a.y+b.y+50)/3} ${b.x} ${b.y}`:`M${a.x} ${a.y} L${b.x} ${b.y}`} onClick={()=>left===b.id?pick(b.id,a.id):pick(a.id,b.id)}/>)}
 </svg>
 {nodes.map(m=><button key={m.id} type="button" style={{left:m.x+'%',top:m.y+'%'}} aria-label={m.id+' '+nameFor(m.id)} title={nameFor(m.id)} aria-pressed={mode!=='all'&&(m.id===left||(mode==='pair'&&m.id===right))} data-lit={mode==='focus'&&strong.has(key(m.id,left))} onClick={()=>tap(m.id)}><img src={portrait(m.id)} alt=""/><span>{m.id}</span></button>)}
 </div>
 <div className="pairInfo">
 <small>{L('한 명을 눌러 TOP 5 보기 · 두 번째 멤버 또는 선을 눌러 비교','Tap a member for Top 5, then a second member or a line','1人で上位5組、2人目か線をタップして比較')}</small>
 <div aria-live="polite"><h3 className="duoNames"><Face id={left}/>{nameFor(left)} <em>×</em> <Face id={right}/>{nameFor(right)}</h3>
 <dl><div><dt>{L('함께 나온 영상','Joint videos','共演動画')}</dt><dd>{clips.length}</dd></div><div><dt>{L('첫 동시 출연일','First dated video','初共演日')}</dt><dd>{dated.at(-1)?.date||'—'}</dd></div></dl></div>
 <h4>{L('최근 영상','Recent videos','最近の動画')}{clips.length>0&&<a className="pairBrowse" href={href('media','all',{member:left,with:right,...(duets?{duet:'1'}:{})})}>{L('전체 보기','View all','すべて見る')} ↗</a>}</h4>
 {clips.slice(0,3).map(v=><button className="pairClip" key={v.id} onClick={()=>play(v)}><span><time>{v.date||'—'}</time>{recordText(v.title)}</span><Faces members={foreground(v.members,[left,right])} limit={2}/>▷</button>)}
 {!clips.length&&<p>{L('공동 영상 기록이 없어요','No shared videos','共演記録なし')}</p>}
 <h4>{nameFor(left)}　/　TOP 5</h4>
 <div className="pairTop">{top.map(({id,p})=><button key={id} aria-pressed={right===id} onClick={()=>pick(left,id)}>{nameFor(id)} <b>{p.clips.length}</b></button>)}</div>
 </div></div>
 {left!==right&&<PairAlbums key={left+right} left={left} right={right}/>}
 <small>{L('전체 기간 공동 태그 영상 기준 · 24인 단체 제외 · 첫 날짜는 기록된 영상 중 가장 이른 날짜입니다.','All-time shared video tags, excluding full-group clips. First date refers to the earliest dated record.','全期間の共通タグ動画。24人全員を除外。初日は記録上の最古の日付です。')}</small>
 {playing&&<VideoModal video={playing} onClose={()=>play(undefined)}/>}
 </section>
}
