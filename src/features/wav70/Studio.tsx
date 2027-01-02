import {Inspection2041} from '../live/Inspection2041'
import { wording } from '../../i18n/wording.js'
import {useMemo,useState,useRef} from 'react'
import type {Video} from '../../data/model'
import {members} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import {memberName} from '../../i18n/records'
import {saveFile} from '../../app/export'
import {L} from '../os/common'
import './studio.css'

const origin='https://www.youtube-nocookie.com'
const link=(v:Video)=>'https://www.youtube.com/watch?v='+v.id
function groups(rows:Video[]){
 const sets=new Map<string,Video[]>()
 for(const v of rows){
  const b=v.broadcast
  if(!v.date||!b?.show||!b.song||v.unavailable)continue
  const id=[v.date,b.show,b.song,b.edition].filter(Boolean).join(' · ')
  if(!sets.has(id))sets.set(id,[])
  const set=sets.get(id)!
  if(!set.some(x=>x.id===v.id))set.push(v)
 }
 return [...sets].filter(([,v])=>v.length>1).sort(([a],[b])=>b.localeCompare(a))
}
function Wall({rows}:{rows:Video[]}){
 const [ids,pick]=useState(()=>rows.slice(0,2).map(v=>v.id))
 const [active,set]=useState(false)
 const [sound,listen]=useState(ids[0])
 const wall=useRef<HTMLDivElement>(null)
 function send(cmd:string,id?:string,args:number[]=[]){
  wall.current?.querySelectorAll('iframe').forEach(f=>{
   if(!id||f.dataset.video===id)f.contentWindow?.postMessage(JSON.stringify({event:'command',func:cmd,args}),origin)
  })
 }
 function audio(id:string){
  send('mute')
  send('unMute',id)
  listen(id)
 }
 return <>
 <div className="picks120">{rows.map(v=>{
  const selected=ids.includes(v.id)
  const label=v.broadcast?.cut==='focus'?v.members[0]:v.broadcast?.cut==='stage'?'STAGE':'GROUP'
  return <button key={v.id} title={wording(v.title)} disabled={!selected&&ids.length===4} aria-pressed={selected} onClick={()=>{
   const next=selected?ids.filter(x=>x!==v.id):[...ids,v.id]
   pick(next);set(false);if(!next.includes(sound))listen(next[0]||'')
  }}>{label} {label?.startsWith('S')&&label!=='STAGE'?v.title.split(' · ')[1]:''}</button>
 })}</div>
 <div className="picks120"><a className="text-link" href={'#/home/replay?video='+(sound||ids[0]||rows[0].id)+'&cams='+ids.join(',')}>STAGE REPLAY</a><button className="launch120" disabled={ids.length<2} onClick={()=>set(!active)}>{active?L('닫기','Close','閉じる'):L('멀티뷰 시작','Open players','再生画面へ')} {ids.length}/4</button>
 {active&&<><button onClick={()=>{audio(sound);send('playVideo')}}>{L('모두 재생','Play all','全再生')}</button><button onClick={()=>send('pauseVideo')}>{L('모두 정지','Pause all','一時停止')}</button><button onClick={()=>send('seekTo',undefined,[0,1])}>{L('처음으로','Rewind','最初から')}</button></>}</div>
 <div ref={wall} className="wall120">{ids.map(id=>{
  const v=rows.find(x=>x.id===id)!
  return <article key={id}>
  {active?<iframe data-video={id} title={wording(v.title)} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" src={origin+'/embed/'+id+'?enablejsapi=1&playsinline=1&mute=1&origin='+encodeURIComponent(location.origin)}/>:<img loading="lazy" alt="" src={'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'}/>}
  <a href={link(v)} target="_blank" rel="noreferrer">{wording(v.title)}</a>
  <button aria-pressed={sound===id} onClick={()=>audio(id)}>{sound===id?L('주 오디오 사용 중','Audio on','音声オン'):L('주 오디오','Audio','音声')}</button></article>
 })}</div>
 <small>{L('각 영상의 시작점이 다를 수 있어요 동시 재생이 제한되면 각 화면에서 재생해 주세요','Start times may vary Use individual controls if needed','開始位置は動画ごとに異なります。必要に応じて各画面で再生してください')}</small>
 </>
}
function Health({rows}:{rows:Video[]}){
 const latest=useFeed('latest')
 const data=latest.value
 const ids=new Set<string>(),duplicates=new Set<string>()
 for(const row of rows)for(const id of [row.id,...row.alternateIds||[]]){
  if(ids.has(id))duplicates.add(id)
  ids.add(id)
 }
 const flagged=rows.filter(x=>x.unavailable),undated=rows.filter(x=>!x.date)
 const issues=data.coverage?.issues
 const report={asOf:data.asOf,syncedAt:data.syncedAt,latestStatus:latest.status,records:rows.length,duplicates:[...duplicates],flagged,undated,coverage:data.coverage}
 return <><Inspection2041/><small>SYNC {data.syncedAt||data.asOf} {latest.status}</small>
 <div className="stats120">{[[L('영상','Videos','動画'),rows.length],[L('중복 ID','Duplicate IDs','重複ID'),duplicates.size],[L('날짜 누락','Undated','日付なし'),undated.length],[L('접근 오류 표시','Flagged','要確認'),flagged.length]].map(([label,n])=><div key={label}><strong>{n.toLocaleString()}</strong>{label}</div>)}</div>
 <small>{L('최근 수집 결과 기준이에요 각 영상의 현재 재생 여부는 원문에서 확인해 주세요','Snapshot flags only Check playback at source','収集時の記録です。再生可否は元の動画でご確認ください')}</small>
 <button className="launch120" onClick={()=>saveFile('wav-health-'+data.asOf+'.json',new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))}>{L('점검 결과 저장','Export report','レポート保存')} ↓ JSON</button>
 <details><summary>{L('점검 대상','Review','確認項目')} {issues?.length??'—'} / {duplicates.size} / {flagged.length+undated.length}</summary>
 {issues?.map(x=><p key={x.id+x.field}>{x.id} {x.field}</p>)}{[...duplicates].map(id=><p key={id}>{id}</p>)}
 {[...new Set([...flagged,...undated])].map(v=><p key={v.id}><a href={link(v)} target="_blank" rel="noreferrer">{v.unavailable?'⚠ ':''}{v.date||'—'} {wording(v.title)}</a></p>)}</details>
 <div className="members120">{members.map(m=>{
  const count=data.coverage?.members.find(x=>x.id===m.id)
  return <a key={m.id} href={'#/members/'+m.id+'/gallery'}><small>{m.id}</small> {memberName(m)}<br/>{L('사진','Photos','写真')} {count?.photos??'—'} {L('영상','Videos','動画')} {rows.filter(x=>x.members.includes(m.id)).length}</a>
 })}</div></>
}
export function Studio({mode}:{mode:number}){
 const feed=useFeed('videos')
 const all=useMemo(()=>groups(feed.value.items),[feed.value])
 const [term,search]=useState(''),[stage,choose]=useState('')
 const filtered=all.filter(([name,rows])=>(name+' '+rows.map(x=>x.title).join(' ')).toLowerCase().includes(term.trim().toLowerCase()))
 const current=filtered.find(([name])=>name===stage)||filtered[0]
 if(feed.status==='fallback')return <p role="status">{L('영상 목록을 불러오고 있어요 연결 상태를 확인해 주세요','Waiting for the video index','動画を読み込み中です')}</p>
 return <div className="studio120"><small>{mode===1?'WAV CINEMA / MULTIVIEW':'ARCHIVE / HEALTH'} {feed.status}</small>
 {mode===2?<Health rows={feed.value.items}/>:<>
 <div className="find120"><input aria-label="Stage search" placeholder={L('멤버, 곡, 방송 검색','Member, song, show','メンバー・曲・番組')} value={term} onChange={e=>search(e.target.value)}/>
 <select aria-label="Stage" value={current?.[0]||''} onChange={e=>choose(e.target.value)}>{filtered.map(([name,v])=><option key={name} value={name}>{wording(name)} ({v.length})</option>)}</select></div>
 {current?<Wall key={current[0]+current[1].map(v=>v.id).join()} rows={current[1]}/>:<p>{L('일치하는 무대가 없어요','No matching stage','該当なし')}</p>}
 </>}</div>
}
