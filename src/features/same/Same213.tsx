import {useMemo,useRef,useState} from 'react'
import {Bookmark,Play} from 'lucide-react'
import {useToday} from '../../app/dates'
import {href} from '../../app/routes'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {useFeed} from '../../data/DataSyncService'
import {nameFor,recordText} from '../../i18n/records'
import {L,storageWarning,useLocal} from '../os/common'
import Deck213 from './Deck213'
import {catalogue,clock,cue,emptyStudio,identical,mark,normalize,points,preview,startPair,type Pair,type Cut} from './same213'
import './same213.css'

type Side='a'|'b'
const sides=['a','b'] as const
const pointName=(p:Pair['point'])=>({
 intro:L('도입부','Intro','イントロ'),first:L('첫 후렴','First chorus','最初のサビ'),
 second:L('두 번째 후렴','Second chorus','2番のサビ'),last:L('마지막 후렴','Final chorus','最後のサビ')
})[p]
const focus=(v:Cut)=>v.broadcast.cut==='focus'&&v.members.length===1?v.members[0]:undefined
const artist=(v:Cut)=>{const id=focus(v);return id?nameFor(id):recordText(v.broadcast.show)}
const kind=(v:Cut)=>v.broadcast.cut==='stage'?L('본무대','Main stage','本編'):v.broadcast.cut==='group'?L('단체 직캠','Group cam','全体カメラ'):L('직캠','Fancam','チッケム')
const label=(v:Cut)=>artist(v)+' '+kind(v)
const sub=(v:Cut)=>focus(v)?recordText(v.broadcast.show):kind(v)
const date=(v:Cut)=>v.date?.replaceAll('-','.')
const swap=(side:Side)=>side==='a'?'b':'a'
const sameTitle=()=>L('같은 구간 비교','Same part','同じパートを比較')

export default function Same213({initial}:{initial:string|null}){
 const {value,status,receivedAt}=useFeed('videos')
 const today=useToday()
 const index=useMemo(()=>catalogue(value.items,today),[value,today])
 if(!index.groups.size)return <section><h1>{sameTitle()}</h1>{status==='fallback'&&!receivedAt?<progress/>:<p role="status">{L('비교할 무대가 아직 없어요','No matching stages yet','比較できるステージがありません')}</p>}</section>
 return <Studio213 data={index} initial={initial}/>
}
function Studio213({data,initial}:{data:ReturnType<typeof catalogue>;initial:string|null}){
 const {groups,videos}=data
 const [raw,save,failed]=useLocal('same213',emptyStudio)
 const book=useMemo(()=>normalize(raw,videos),[raw,videos])
 const [chosen,choose]=useState(()=>startPair(data,initial,book.last)!)
 const pair=videos.has(chosen.a)&&videos.get(chosen.a)?.broadcast.song===videos.get(chosen.b)?.broadcast.song?chosen:startPair(data,null,book.last)!
 const {point}=pair
 const cuts={a:videos.get(pair.a)!,b:videos.get(pair.b)!}
 const song=cuts.a.broadcast.song,rows=groups.get(song)!
 const [side,replace]=useState<Side>('b')
 const [issue,flag]=useState('')
 const [active,set]=useState<{side:Side;id:string;start:number;key:number}|null>(null)
 const serial=useRef(0)
 const [now,sample]=useState<number|null>(null)
 const [filter,search]=useState('')
 const [limit,more]=useState(5)
 const [open,expand]=useState(false)
 const contains=book.pairs.some(x=>identical(x,pair))
 const available=rows.filter(v=>v.id!==pair.a&&v.id!==pair.b)
 const others=available.filter(v=>(label(v)+' '+sub(v)+' '+date(v)+' '+(focus(v)||'')).toLowerCase().includes(filter.trim().toLowerCase()))
 const confirmed=sides.every(id=>cue(book,cuts[id],point)!==undefined)
 const slot=active&&active.id===pair[active.side]?active.side:null
 const target=slot?swap(slot):'a'
 const lead=song.lastIndexOf(' ')
 function stop(){serial.current++;set(null);sample(null);flag('')}
 function select(next:Pair){
  stop();choose(next);save({...book,last:next});search('');more(5)
 }
 function toggle(p:Pair){
  const saved=book.pairs.some(x=>identical(x,p))
  save({...book,last:pair,pairs:saved?book.pairs.filter(x=>!identical(x,p)):[p,...book.pairs].slice(0,60)})
 }
 function play(s:Side,at?:number){
  const video=cuts[s],start=at??cue(book,video,point)??preview(video,point)??0
  flag('');sample(null);set({side:s,id:video.id,start,key:++serial.current})
  save({...book,last:pair})
  if(window.matchMedia('(max-width: 740px)').matches)requestAnimationFrame(()=>document.getElementById('cut213-'+s)?.scrollIntoView({block:'nearest'}))
 }
 function frame(s:Side){
  const video=cuts[s],member=focus(video),at=cue(book,video,point)
  const suggested=preview(video,point)
  const number=s.toUpperCase()
  const live=slot===s&&active
  const time=live&&now!==null?now:at
  const shift=(n:number)=>{if(at!==undefined)save({...mark(book,video,point,Math.round((at+n)*1000)/1000),last:pair})}
  const prefix=number+' '
  return <figure key={s} id={'cut213-'+s} data-live={!!live} data-side={s}>
   <div className="screen213">
    {live?<Deck213 key={live.key} video={video} start={live.start}
      onTime={n=>{if(live.key===serial.current)sample(n)}}
      onError={()=>{if(live.key===serial.current){stop();flag(video.id)}}}/>:
     <button className="cover213" aria-label={prefix+label(video)+' '+L('재생','Play','再生')} onClick={()=>play(s)}>
      <VideoThumbnail id={video.id} label={artist(video)} large/><span><Play size={20} fill="currentColor"/></span>
     </button>}
   </div>
   <figcaption><i>{number}</i><div><strong>{artist(video)}{member?' '+kind(video):''}</strong>
    <small>{sub(video)}<time>{date(video)}</time></small></div>
    {live?<button className="stop213" onClick={stop}>{L('닫기','Close','閉じる')}</button>:
     <button className="start213" onClick={()=>play(s)}>{at!==undefined?L('지정한 시각','My cue','登録位置'):suggested!==undefined?L('미리보기','Preview','プレビュー'):L('처음부터','From start','最初から')} <time>{clock(at??suggested??0)}</time></button>}
   </figcaption>
   {issue===video.id&&<div className="feedback213" role="alert">{L('이 위치에서 재생할 수 없어요','Playback unavailable here','ここから再生できません')} <button onClick={()=>play(s,0)}>{L('처음부터 다시 시도','Retry from start','最初から再試行')}</button></div>}
   {(live||at!==undefined)&&<div className="edit213">
    {live&&<><time>{now!==null?clock(now):'--:--'}</time>
     <button disabled={now===null} onClick={()=>{if(now!==null)save({...mark(book,video,point,now),last:pair})}}>{L('현재 위치 지정','Set cue here','現在位置を登録')}</button></>}
    {at!==undefined&&<>
     <button className="seek213" onClick={()=>play(s,at)}>{pointName(point)}　{clock(at)}</button>
     <span className="trim213">
      <button disabled={at<0.1} onClick={()=>shift(-.1)} aria-label={prefix+L('0.1초 앞당기기','0.1 seconds earlier','0.1秒早く')}>{L('0.1초 전','0.1 s earlier','0.1秒前')}</button>
      <button disabled={at>=3599.9} onClick={()=>shift(.1)} aria-label={prefix+L('0.1초 늦추기','0.1 seconds later','0.1秒遅く')}>{L('0.1초 후','0.1 s later','0.1秒後')}</button>
     </span>
     <button aria-label={prefix+L('시각 해제','Clear cue','登録解除')} onClick={()=>save(mark(book,video,point))}>{L('해제','Clear','解除')}</button></>}
    {member&&time!==undefined&&<a href={href('my','lookbook',{member,video:video.id,at:String(Math.floor(time))})}>{L('룩북에 연결','Link to lookbook','ルックブックに登録')}</a>}
   </div>}
  </figure>
 }
 return <section className="same213" aria-label={sameTitle()}>
  <div className="opener213">
   <div><div className="small213"><a href="#/home/replay">Stage Replay</a><span/>Same Part</div>
    <h1 tabIndex={-1}>{lead>0?<>{song.slice(0,lead)} <em>{song.slice(lead+1)}</em></>:song}</h1></div>
   <p>{L('다시 보고 싶은 그 후렴을','Revisit a favourite chorus','好きなサビを')}<br/>{L('다른 날의 무대에서도 만나보세요','on a different day','別の日のステージでも')}</p>
   <button className="save213" aria-pressed={contains} onClick={()=>toggle(pair)}><Bookmark size={16} fill={contains?'currentColor':'none'}/>{contains?L('저장한 조합','Saved','保存済み'):L('이 조합 저장','Save pairing','組み合わせを保存')}</button>
  </div>
  {initial&&!videos.has(initial)&&<p role="status">{L('비교할 짝을 찾지 못해 다른 무대를 열었어요','No matching pair for this clip, showing other stages','比較できる動画がないため別のステージを表示しています')}</p>}
  {failed&&<p role="alert">{storageWarning()}</p>}
  <div className="duet213">{sides.map(frame)}</div>
  <div className="pair213">
   <div><small>{L('같은 구간','Same part','同じパート')}</small><strong>{pointName(point)}</strong></div>
   <div className="points213">{points.map(p=><button key={p} aria-pressed={p===point} onClick={()=>select({...pair,point:p})}>{pointName(p)}</button>)}</div>
   <button className="switch213" disabled={!confirmed} onClick={()=>play(target)}>{slot?L(target.toUpperCase()+'로 전환','Switch to '+target.toUpperCase(),target.toUpperCase()+' に切替'):L('같은 구간 재생','Play from cue','登録位置から再生')}</button>
  </div>
  <div className="explain213">
   <p role="status">{confirmed?L('전환하면 각 영상에 지정한 시각부터 재생해요','Switching starts at the cue you set for each video','切り替えると登録位置から再生します'):
   L('두 영상에서 같은 동작이 나올 때 각각 ‘현재 위치 지정’을 눌러 주세요','Set a cue at the same move in both videos to switch','両方の動画で同じ振りの位置を登録してください')}
   {!confirmed&&sides.some(s=>preview(cuts[s],point)!==undefined&&cue(book,cuts[s],point)===undefined)&&<small>{L('미리보기는 장면을 찾기 위한 대략적인 위치예요','Preview times are estimates','プレビューはおおよその位置です')}</small>}</p>
   <button aria-expanded={open} onClick={()=>expand(!open)}>{L('내 조합','My pairings','保存リスト')}　{book.pairs.length}</button>
  </div>
  {open&&<div className="saved213">{!book.pairs.length&&<p>{L('마음에 든 두 무대를 이 기기에 저장할 수 있어요','Save your favourite pairings here on this device','お気に入りをこの端末に保存できます')}</p>}
   {book.pairs.map(p=><div key={p.a+p.b+p.point}><button onClick={()=>select(p)}>{videos.get(p.a)!.broadcast.song}　{pointName(p.point)}　{sides.map(t=>artist(videos.get(p[t])!)+' '+date(videos.get(p[t])!)).join(' / ')}</button>
    <button onClick={()=>toggle(p)}>{L('삭제','Remove','削除')}</button></div>)}</div>}
  <div className="pick213"><h2>{L('다른 무대로 바꾸기','Choose another stage','ステージを選ぶ')}</h2>
   <select aria-label={L('곡 선택','Select song','曲を選択')} value={song} onChange={e=>{const [a,b]=groups.get(e.target.value)!;select({a:a.id,b:b.id,point:'first'})}}>
    {[...groups.keys()].map(x=><option value={x} key={x}>{x}</option>)}</select>
   {available.length>0&&<>{sides.map(s=><button key={s} aria-pressed={s===side} onClick={()=>replace(s)}>{s.toUpperCase()} {L('교체','Replace','を変更')}</button>)}</>}
  </div>
  <div className="rail213">{others.slice(0,limit).map(v=><button key={v.id} data-id={v.id} onClick={()=>{select({...pair,[side]:v.id});document.getElementById('cut213-'+side)?.scrollIntoView({block:'nearest'})}}>
   <VideoThumbnail id={v.id} label={artist(v)}/><span><b>{artist(v)}</b><time>{date(v)?.slice(5)}</time></span><small>{sub(v)}</small>
  </button>)}</div>
  {available.length>5&&<div className="find213">
   <input type="search" value={filter} onChange={e=>{search(e.target.value);more(5)}} aria-label={L('무대 검색','Find a stage','ステージ検索')} placeholder={L('멤버 이름이나 방송명','Member or show','メンバー名や番組名')}/>
   {!others.length?<span role="status">{L('검색한 무대가 없어요','No matches','該当なし')}</span>:others.length>limit&&<button onClick={()=>more(limit+10)}>{L('더 보기','Show more','もっと見る')}　{limit} / {others.length}</button>}</div>}
 </section>
}
