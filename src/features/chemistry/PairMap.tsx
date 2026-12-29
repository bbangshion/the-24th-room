import {Face,Faces,foreground} from '../../components/Cast'
import {useLocale} from '../../i18n/locale'
import {lazy,Suspense,memo,useMemo,useState,useEffect,useRef} from 'react'
import {members} from '../../data/catalog'
import type {MemberId,Video} from '../../data/model'
import {useToday} from '../../app/dates'
import {nameFor,recordText} from '../../i18n/records'
import {VideoModal} from '../../components/Cards'
import {href} from '../../app/routes'

import {L} from '../os/common'
import './pairs.css'
import '../records/records.css'

const PairScenes=lazy(()=>import('../records/PairScenes'))
const nodes=members.map(({id},i)=>{
 const theta=Math.PI*i/12
 return {id,x:50+44*Math.sin(theta),y:50-44*Math.cos(theta)}
})
const key=(a:MemberId,b:MemberId)=>a<b?a+b:b+a
// Geometry is independent of the selected duo. Keep paths in fixed DOM order.
const edges=nodes.flatMap((a,i)=>nodes.slice(i+1).map(b=>({
 a,b,k:key(a.id,b.id),d:Math.hypot(a.x-b.x,a.y-b.y)<23?`M${a.x} ${a.y} Q${(a.x+b.x+50)/3} ${(a.y+b.y+50)/3} ${b.x} ${b.y}`:`M${a.x} ${a.y} L${b.x} ${b.y}`
})))
const edgeByKey=new Map(edges.map(e=>[e.k,e]))
function indexPairs(videos:Video[],today:string){
 const pairs=edges.map(e=>({...e,clips:[] as Video[],duets:[] as Video[]}))
 const lookup=new Map(pairs.map(p=>[p.k,p]))
 const seen=new Set<string>()
 const rows:{v:Video,ids:MemberId[]}[]=[]
 for(const v of videos){
  if(v.unavailable||v.members.length<2||seen.has(v.id)||(v.date&&v.date>today))continue
  const ids=[...new Set(v.members)]
  if(ids.length<2||ids.length>=24)continue
  seen.add(v.id)
  rows.push({v,ids})
 }
 // Sort once, then append to each applicable pair in the same order.
 rows.sort(({v:a},{v:b})=>(b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id))
 for(const {v,ids} of rows){
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   const p=lookup.get(key(ids[i],ids[j]))
   if(!p)continue
   p.clips.push(v)
   if(ids.length===2)p.duets.push(v)
  }
 }
 return {pairs,lookup}
}
type Props={year:string;choose:(y:string)=>void;initialDuet:boolean;initialScenes:boolean;videos:Video[],left:MemberId,right:MemberId,onPick:(a:MemberId,b:MemberId)=>void}
function PairMap({year,choose,initialDuet,initialScenes,videos,left,right,onPick}:Props){
 useLocale()
 const today=useToday()
 const [duets,onlyTwo]=useState(initialDuet)
 const [openScenes,toggle]=useState(initialScenes)
 const {pairs,lookup}=useMemo(()=>indexPairs(videos,today),[videos,today])
 const browse=useRef<HTMLAnchorElement>(null)
 const restored=useRef(false)
 function remember(e:React.MouseEvent<HTMLAnchorElement>){
  if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  const search=new URLSearchParams({left,right,year,duet:duets?'1':'0',scenes:openScenes?'1':'0'}).toString()
  const top=e.currentTarget.getBoundingClientRect().top
  history.replaceState({...history.state,pair14:{hash:location.hash,search,top}},'')
 }
 useEffect(()=>{
  const data=history.state?.pair14
  if(restored.current||data?.hash!==location.hash||!Number.isFinite(data?.top)||!browse.current)return
  const id=requestAnimationFrame(()=>{
   if(!browse.current)return
   window.scrollBy({top:browse.current.getBoundingClientRect().top-data.top,behavior:'instant'})
   restored.current=true
   const next={...history.state}
   delete next.pair14
   history.replaceState(next,'')
  })
  return ()=>cancelAnimationFrame(id)
 },[videos,left,right,duets,year])
 const bucket=duets?'duets':'clips'
 const [view,change]=useState({mode:'all',left,right})
 const mode=view.left===left&&view.right===right?view.mode:'pair'
 const set=(mode:string,a=left,b=right)=>change({mode,left:a,right:b})
 const [playing,play]=useState<Video>()
 const ranks=nodes.filter(m=>m.id!==left).map(m=>({id:m.id,p:lookup.get(key(left,m.id))!})).sort((a,b)=>b.p[bucket].length-a.p[bucket].length||a.id.localeCompare(b.id))
 const top=ranks.slice(0,5).filter(r=>r.p[bucket].length)
 const strong=new Set(top.map(r=>r.p.k))
 const current=lookup.get(key(left,right))
 const clips=current?.[bucket]||[]
 const years=useMemo(()=>[...new Set(clips.flatMap(c=>c.date?[c.date.slice(0,4)]:[]))].sort().reverse(),[clips])
 const selected=year?clips.filter(v=>v.date?.startsWith(year)):clips
 const dated=selected.filter(c=>c.date)
 function pick(a:MemberId,b:MemberId){set('pair',a,b);onPick(a,b)}
 function tap(id:MemberId){
  if(mode==='focus'&&left!==id)return pick(left,id)
  if(mode==='focus'&&left===id){set('all');return}

  const best=pairs.filter(p=>p.a.id===id||p.b.id===id).sort((a,b)=>b[bucket].length-a[bucket].length)[0]
  const partner=best.a.id===id?best.b.id:best.a.id
  set('focus',id,partner);onPick(id,partner)
 }
 const level=(k:string)=>mode==='all'?1:mode==='pair'?Number(current?.k===k)*3:strong.has(k)?2:0
 return <section className="pairAtlas">
 <header><h3>{L('케미 지도','Pair map','ケミマップ')}</h3><button onClick={()=>{onlyTwo(false);choose('');set('all')}}>{L('전체 연결','All pairs','すべて')} {pairs.length}</button></header>
 <div className="duets13">{[false,true].map(x=><button key={String(x)} aria-pressed={duets===x} onClick={()=>onlyTwo(x)}>{x?L('두 명만 태그','Two tags only','2人タグのみ'):L('전체 공동 출연','All appearances','共演すべて')}</button>)}</div>
 <div className="pairLayout"><div className="pairWheel">
 <svg viewBox="0 0 100 100" aria-hidden="true" onClick={event=>{
   const target=event.target
   if(!(target instanceof SVGElement))return
   const edge=edgeByKey.get(target.dataset.pair||'')
   if(edge)left===edge.b.id?pick(edge.b.id,edge.a.id):pick(edge.a.id,edge.b.id)
 }}>
 {edges.map(e=><path fill="none" key={e.k} data-pair={e.k} data-level={level(e.k)} d={e.d}/>)}
 </svg>
 {nodes.map(m=><button key={m.id} type="button" style={{left:m.x+'%',top:m.y+'%'}} aria-label={m.id+' '+nameFor(m.id)} title={nameFor(m.id)} aria-pressed={mode!=='all'&&(m.id===left||(mode==='pair'&&m.id===right))} data-lit={mode==='focus'&&strong.has(key(m.id,left))} onClick={()=>tap(m.id)}><Face id={m.id}/><span>{m.id}</span></button>)}
 </div>
 <div className="pairInfo">
 <small>{L('한 명을 누르면 TOP 5가 보여요 두 번째 멤버나 선을 누르면 둘을 비교할 수 있어요','Tap a member for Top 5, then a second member or a line','1人で上位5組、2人目か線をタップして比較')}</small>
 <div aria-live="polite"><h3 className="duoNames"><Face id={left}/>{nameFor(left)} <em>×</em> <Face id={right}/>{nameFor(right)}</h3>
 <dl><div><dt>{L('공동 태그 영상','Co-tagged videos','共通タグ動画')}</dt><dd>{selected.length}</dd></div><div><dt>{L('가장 이른 기록','First dated video','最初の記録')}</dt><dd>{dated.at(-1)?.date||'—'}</dd></div></dl> <small>{L('24명 전원 태그를 빼고 전체 기간에서 TOP 5를 골랐어요','Full-group tags excluded Top 5 spans all years','24人全員のタグは除きます。上位5組は全期間')}</small></div>
 <div className="recTools pairActions">
 <select aria-label={L('케미 연도','Pair year','ケミ年')} value={year} onChange={e=>choose(e.target.value)}><option value="">{L('모든 연도','All years','全年')}</option>{[...new Set([...years,...(year?[year]:[])])].map(y=><option key={y}>{y}</option>)}</select>
 <button aria-expanded={openScenes} onClick={()=>{toggle(!openScenes);if(!openScenes)setTimeout(()=>document.querySelector('.sceneAnchor')?.scrollIntoView({block:'start'}),60)}}>{openScenes?L('장면 접기','Hide moments','閉じる'):L('장면 찾기','Find moments','シーン検索')}</button></div>
 <h4>{L('최근 영상','Recent videos','最近の動画')}{selected.length>0&&<a className="pairBrowse" ref={browse} onClick={remember} href={href('media','all',{member:left,with:right,...(year?{year}:{}),...(duets?{duet:'1'}:{})})}>{L('전체 보기','View all','すべて見る')}</a>}</h4>
 {selected.slice(0,3).map(v=><button className="pairClip" key={v.id} onClick={()=>play(v)}><span><time>{v.date||'—'}</time>{recordText(v.title)}</span><Faces members={foreground(v.members,[left,right])} limit={2}/>▷</button>)}
 {!selected.length&&<p>{L('두 사람이 함께 나온 영상을 아직 찾지 못했어요','No shared videos','共演記録なし')}</p>}
 <h4>{nameFor(left)}　/　TOP 5</h4>
 <div className="pairTop">{top.map(({id,p})=><button key={id} aria-pressed={right===id} onClick={()=>pick(left,id)}>{nameFor(id)} <b>{p[bucket].length}</b></button>)}</div>
 </div></div>

 {openScenes&&<div className="sceneAnchor"><Suspense fallback={<progress/>}><PairScenes key={left+right+String(duets)} left={left} right={right} clips={clips} years={years} year={year} choose={choose}/></Suspense></div>}
 {playing&&<VideoModal video={playing} onClose={()=>play(undefined)}/>}
 </section>
}

export default memo(PairMap)
