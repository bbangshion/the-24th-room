import {identity,rankVideos,updateLedger} from './discovery'
import {useEffect,useMemo,useState} from 'react'
import {useWav,toggleFavorite} from '../../app/wavState'
import {useToday} from '../../app/dates'
import {href} from '../../app/routes'
import {saveFile} from '../../app/export'
import {members} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import type {MemberId,Video,Photo,Objekt} from '../../data/model'
import {nameFor,recordText} from '../../i18n/records'
import {PhotoCard,PhotoModal,VideoCard,VideoModal,inHistory} from '../../components/Cards'
import {ObjektCard,ObjektModal} from '../objekt/ObjektCards'
import {cueStore,type Cue} from '../os/cues'
import {L,normalize,portrait,useJson,read,write} from '../os/common'
import './universe.css'

type Row=Video|Photo|Objekt
const newest=(a:Row,b:Row)=>(b.date||'').localeCompare(a.date||'')
const all=()=>L('전체','All','すべて')
const options=()=>members.map(({id})=><option key={id} value={id}>{id} · {nameFor(id)}</option>)
function Shelf({rows}:{rows:Row[]}){
 const [max,more]=useState(6),[item,open]=useState<Row>()
 const close=()=>open(undefined)
 return <>{!rows.length&&<p>{L('조건에 맞는 기록이 없어요.','No matching records.','該当する記録がありません。')}</p>}
 <div className="muGrid">{rows.slice(0,max).map(x=>x.kind==='photo'?<PhotoCard key={x.id} photo={x} open={()=>open(x)}/>:x.kind==='objekt'?<ObjektCard key={x.id} item={x} open={()=>open(x)}/>:<VideoCard key={x.id} video={x} open={()=>open(x)}/>)}</div>
 {rows.length>max&&<button className="muBtn" onClick={()=>more(max+12)}>{L('더 보기','More','もっと見る')} · {max} / {rows.length}</button>}
 {item&&(item.kind==='photo'?<PhotoModal photo={item} onClose={close}/>:item.kind==='objekt'?<ObjektModal item={item} onClose={close}/>:<VideoModal video={item} onClose={close}/>)}</>
}
function Scenes({videos}:{videos:Video[]}){
 const chapters=useJson<Cue[]>('data/os/chapters.json',[])
 const [local,set]=useState<Cue[]>([]),[query,search]=useState(''),[signal,limit]=useState(true),[active,play]=useState<Cue>(),[max,more]=useState(10),[error,fail]=useState(false)
 useEffect(()=>{cueStore().then(set).catch(()=>fail(true))},[])
 const index=useMemo(()=>new Map(videos.map(v=>[v.id,v])),[videos])
 const words=query.trim().split(/\s+/).map(normalize)
 const hits=local.concat(chapters).filter(c=>{
 const v=index.get(c.video)
 if(!v||signal&&v.kind!=='signal')return false
 const text=normalize([v.title,...v.members.flatMap(id=>[id,nameFor(id)]),c.text].join(' '))
 return words.every(w=>text.includes(w))
 })
 const film=active&&index.get(active.video)
 return <><div className="muTools"><input type="search" aria-label="Scene search" value={query} placeholder={L('멤버 + 대사 또는 제목','Member + dialogue or title','メンバー＋セリフ・タイトル')} onChange={e=>{search(e.target.value);more(10)}}/><label><input type="checkbox" checked={signal} onChange={()=>limit(!signal)}/> SIGNAL</label><a href={href('home','os',{},'scenes')}>{L('자막·메모 추가','Import subtitles or notes','字幕・メモ追加')} ↗</a></div>
 <p>{L('영상 단위 멤버 태그 · 등록된 자막과 챕터, 내 메모만 검색','Video-level tags · Indexed subtitles, chapters and notes only','動画単位のタグ・登録字幕、チャプター、メモのみ')} · {hits.length}</p>
 {!hits.length&&<p>{local.length+chapters.length===0?L('아직 등록된 장면이 없어요. 위 링크에서 영상을 선택하고 SRT·VTT 자막이나 시간 메모를 추가해 주세요.','Choose a video using the link above and add SRT, VTT or a timed note.','上のリンクで動画を選び、SRT・VTT字幕や時間メモを追加してください。'):L('검색어를 줄이거나 SIGNAL 필터를 해제해 보세요.','Try fewer words or turn off SIGNAL.','検索語を減らすか、SIGNALを解除してください。')}</p>}
 {error&&<p>{L('기기 자막을 읽지 못했어요','Local tracks unavailable','端末の字幕を読み込めません')}</p>}
 {hits.slice(0,max).map((c,i)=><button key={i} className="muLine" onClick={()=>play(c)}><b>{Math.floor(c.sec/60)}:{String(c.sec%60).padStart(2,'0')}</b><span>{c.text}<small>{recordText(index.get(c.video)!.title)}</small></span></button>)}
 {hits.length>max&&<button className="muBtn" onClick={()=>more(max+20)}>+ {Math.min(20,hits.length-max)}</button>}
 {film&&active&&<VideoModal video={film} startAt={active.sec} autoPlay onClose={()=>play(undefined)}/>}</>
}
function Recap({videos}:{videos:Video[]}){
 const wav=useWav(),today=useToday()
 const [period,choose]=useState(today.slice(0,7)),[error,fail]=useState(false)
 const sets=[wav.watched,wav.saved,wav.owned,wav.wish]
 const dates=sets.flatMap(s=>Object.values(s)).concat(today)
 const periods=[...new Set(dates.flatMap(d=>[d.slice(0,4),d.slice(0,7)]))].sort().reverse()
 const labels=[L('시청 표시','Watched','視聴済み'),L('저장 영상','Saved','保存動画'),L('소장 등록','Owned','所持登録'),L('위시 등록','Wishlist','欲しい物')]
 const counts=sets.map(s=>Object.values(s).filter(d=>d.startsWith(period)).length)
 const seen=videos.filter(v=>[v.id,...v.alternateIds||[]].some(id=>wav.watched[id]?.startsWith(period)))
 const top=members.map(({id})=>({id,n:seen.filter(v=>v.members.includes(id)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,3)
 async function poster(){
 try{
 fail(false)
 const c=document.createElement('canvas');c.width=1080;c.height=1920
 const g=c.getContext('2d')!
 const bg=g.createLinearGradient(0,0,1080,1920);bg.addColorStop(0,'#392948');bg.addColorStop(.55,'#181622');bg.addColorStop(1,'#0d1016');g.fillStyle=bg;g.fillRect(0,0,1080,1920)
 function line(s:string,y:number,size:number,color='#faf4e9'){g.fillStyle=color;g.font=size+'px sans-serif';g.fillText(s,88,y,900)}
 line('THE 24TH     /     MY UNIVERSE',135,30);line('WAV RECAP',345,122);line(period||'ALL TIME',455,56,'#dcb99b')
 labels.forEach((s,i)=>{line(s,655+i*165,39);g.fillStyle='#f2cba9';g.font='80px Georgia';g.textAlign='right';g.fillText(String(counts[i]),990,655+i*165);g.textAlign='left';g.fillRect(88,695+i*165,904,1)})
 line('MEMBER TAGS   /   WATCHED',1390,32,'#dcb99b')
 top.forEach(({id,n},i)=>line(id+'    '+nameFor(id)+'    ·    '+n,1490+i*90,53))
 line('tripleS     ×     WAV',1820,32)
 const blob=await new Promise<Blob|null>(r=>c.toBlob(r))
 if(!blob)throw Error()
 saveFile('WAV-'+(period||'all')+'.png',blob)
 }catch{fail(true)}
 }
 return <><div className="muTools"><select aria-label="Period" value={period} onChange={e=>choose(e.target.value)}><option value="">{all()}</option>{periods.map(p=><option key={p}>{p}</option>)}</select><button className="muBtn" onClick={poster}>↓ PNG · 9:16</button></div>
 <div className="muStats">{counts.map((n,i)=><div key={i}><small>{labels[i]}</small><strong>{n}</strong></div>)}</div>
 <p>{L('현재 남아 있는 기록의 등록일 기준 · 시청 영상 멤버 태그 상위 3명','Current records by mark date · Top 3 watched video tags','現在の記録の登録日別・視聴動画のタグ上位3人')}</p>
 {top.map(x=><span className="muTag" key={x.id}>{nameFor(x.id)} · {x.n}</span>)}{error&&<p>{L('저장 실패','Export failed','保存失敗')}</p>}</>
}
function Discovery({videos,photos,cards,ready}:{videos:Video[],photos:Photo[],cards:Objekt[],ready:boolean}){
 const wav=useWav()
 const [mode,select]=useState(0),[fav,only]=useState(false),[failed,fail]=useState(false)
 const [ledger,setLedger]=useState<Awaited<ReturnType<typeof updateLedger>>>()
 const items=useMemo(()=>[...videos,...photos,...cards],[videos,photos,cards])
 const keys=useMemo(()=>items.map(identity),[items])
 useEffect(()=>{
  let active=true
  if(ready)updateLedger(keys).then(x=>{if(active){setLedger(x);fail(false)}}).catch(()=>{if(active)fail(true)})
  return ()=>{active=false}
 },[keys,ready])
 const added=useMemo(()=>new Set(ledger?.pending),[ledger])
 const picks=useMemo(()=>rankVideos(videos,wav,added),[videos,wav,added])
 const fresh=useMemo(()=>items.filter(r=>added.has(identity(r))&&(!fav||!wav.favorites.length||r.members.some(id=>wav.favorites.includes(id)))).sort(newest),[items,added,fav,wav.favorites])
 const groups=[fresh.filter(r=>r.kind!=='photo'&&r.kind!=='objekt'),fresh.filter(r=>r.kind==='photo'),fresh.filter(r=>r.kind==='objekt')]
 const rows=groups[mode-1]||[]
 const [active,open]=useState<Video>()
 const labels=[L('추천','For you','おすすめ'),'Video','Photo','Objekt']
 return <section className="muDiscovery">
 <div className="muTop"><strong>{L('나의 발견','Discover','見つける')}</strong><span>{L('새 기록','New','新着')} · {ready&&ledger&&!failed?fresh.length:'—'}</span></div>
 {!ready||failed||!ledger?<p role="status">{failed?L('기기 저장소 접근 실패 · 신규 집계를 중단했어요.','Storage unavailable. Tracking paused.','ストレージ利用不可・集計停止中'):L('전체 자료 확인 중 · 연결이 필요해요.','Waiting for complete online data.','全データの取得待ちです。')}</p>:
 <small>{new Date(ledger.started).toLocaleDateString()} · {L('첫 피드 방문 후 이 기기에 새로 들어온 미확인 자료','Unconfirmed additions since your first feed visit on this device','この端末での初回フィード表示以降の未確認追加分')}</small>}
 <Tabs names={labels.map((s,i)=>i?s+' '+(ledger&&ready&&!failed?groups[i-1].length:'–'):s)} active={mode} pick={select}/>
 {mode===0?<><small>{L('미시청 영상 중 최애·시청 및 저장 기록·신규 여부를 반영해요.','Unwatched picks based on favorites, history, saves and new arrivals.','推し・視聴・保存履歴と新着から未視聴動画を提案します。')}</small>
 <div className="muRail">{picks.map(({v,favorites,weight,saved,fresh})=><div key={v.id}>
 <small>{fresh?'NEW · ':''}{saved?'★ ':''}{favorites.length?favorites.slice(0,3).map(x=>nameFor(x)).join(' · '):weight?L('관심 멤버','Related members','関連メンバー'):L('미시청','Unwatched','未視聴')}</small>
 <VideoCard video={v} open={()=>open(v)}/></div>)}</div>
 {!picks.length&&<p>{L('추천할 영상이 없어요.','No videos to recommend.','おすすめはありません。')}</p>}
 {active&&<VideoModal video={active} onClose={()=>open(undefined)}/>}</>:ready&&ledger&&!failed?<><div className="muTools">
 {wav.favorites.length>0&&<label><input type="checkbox" checked={fav} onChange={()=>only(!fav)}/> {L('최애만','Favorites only','推しのみ')}</label>}
 {rows.length>0&&<button className="muBtn" onClick={async()=>{try{setLedger(await updateLedger(keys,rows.map(identity)))}catch{fail(true)}}}>{L('필터 결과 모두 확인','Mark filtered results as seen','絞り込み結果を確認済みにする')} · {rows.length}</button>}</div>
 <Shelf key={mode+String(fav)} rows={rows}/></>:null}
 </section>
}
function Panel({tab}:{tab:number}){
 const wav=useWav(),a=useFeed('archive'),v=useFeed('videos')
 const videos=useMemo(()=>[...v.value.items].sort(newest),[v.value])
 const [kind,pick]=useState(0),[id,focus]=useState<MemberId>(wav.favorites[0]||'S01'),[pair,compare]=useState<MemberId>(),[season,change]=useState(''),[klass,grade]=useState(''),[filter,set]=useState('')
 const {photos,objekts}=a.value
 const today=useToday()
 const [editing,edit]=useState(!wav.favorites.length)
 const [since,after]=useState(()=>read<string>('feed.since',''))
 const match=(r:Row)=>(!since||!!r.date&&r.date>=since)&&(!wav.favorites.length||r.members.some(m=>wav.favorites.includes(m)))
 const status= v.status!=='live'||a.status!=='live'
 if(tab===1)return <Scenes videos={videos}/>
 if(tab===4)return <Recap videos={videos}/>
 if(tab===2){
 const group=objekts.filter(r=>(!filter||r.members.some(m=>m===filter))&&(!season||r.season===season)&&(!klass||r.klass===klass))
 const owned=group.filter(x=>wav.owned[x.id]).length
 const rows=group.filter(r=>kind===0?!wav.owned[r.id]:kind===1?wav.wish[r.id]&&!wav.owned[r.id]:wav.owned[r.id]).sort(newest)
 return <><div className="muTools"><select aria-label="Member" value={filter} onChange={e=>set(e.target.value)}><option value="">{all()}</option>{options()}</select>
 <select aria-label="Season" value={season} onChange={e=>change(e.target.value)}><option value="">Season · {all()}</option>{[...new Set(objekts.map(x=>x.season))].map(s=><option key={s}>{s}</option>)}</select>
 <select aria-label="Class" value={klass} onChange={e=>grade(e.target.value)}><option value="">Class · {all()}</option>{[...new Set(objekts.map(x=>x.klass))].map(s=><option key={s}>{s}</option>)}</select></div>
 <p>{L('소장','Owned','所持')} {owned} / {group.length} · {group.length?(100*owned/group.length).toFixed(1)+'%':'—'}</p><progress max={group.length||1} value={owned}/>
 <Tabs names={[L('미보유','Missing','未所持'),L('미보유 위시','Wanted','未所持の希望'),L('소장','Owned','所持')]} active={kind} pick={pick}/><Shelf key={[filter,season,klass,kind].join()} rows={rows}/></>
 }
 if(tab===3){
 const base=[...videos,...photos].filter(r=>r.members.includes(id)&&r.members.length<24)
 const rank=members.filter(m=>m.id!==id).map(m=>({id:m.id,n:base.filter(r=>r.members.includes(m.id)).length})).sort((a,b)=>b.n-a.n)
 const other=pair||rank[0].id
 const rows=base.filter(r=>r.members.includes(other)&&(kind===0||((r.kind==='photo')===(kind===1)))).sort(newest)
 return <><div className="muTools"><select aria-label="First member" value={id} onChange={e=>{focus(e.target.value as MemberId);compare(undefined)}}>{options()}</select>×<select aria-label="Second member" value={other} onChange={e=>compare(e.target.value as MemberId)}>{rank.map(x=><option key={x.id} value={x.id}>{nameFor(x.id)} · {x.n}</option>)}</select></div>
 <p>{L('사진·영상 공동 태그 수 · 24인 단체 제외','Shared photo and video tags · Full group excluded','写真・動画の共通タグ数・全員分を除く')}</p>
 {rank.slice(0,5).map(x=><button key={x.id} onClick={()=>compare(x.id)} className="muBar" aria-pressed={other===x.id}><span>{nameFor(x.id)}</span><i style={{width:100*x.n/(rank[0].n||1)+'%'}}/><b>{x.n}</b></button>)}
 <Tabs names={[all(),'Photo','Video']} active={kind} pick={pick}/><p>{nameFor(id)} × {nameFor(other)} · {rows.length}</p><Shelf key={id+other+kind} rows={rows}/></>
 }
 const rows=kind===0?videos.filter(x=>match(x)&&x.kind==='signal'&&!inHistory(x,wav.watched)):kind===1?photos.filter(match).sort(newest):kind===2?objekts.filter(match).sort(newest):videos.filter(x=>match(x)&&x.kind==='fancam')
 return <><details open={editing} onToggle={e=>edit(e.currentTarget.open)}><summary>{L('MY WAV 최애 설정','MY WAV favorites','MY WAV 推し設定')} · {wav.favorites.map(x=>nameFor(x)).join(' / ')||all()}</summary>
 <div className="muPeople">{members.map(m=><button key={m.id} aria-pressed={wav.favorites.includes(m.id)} onClick={()=>toggleFavorite(m.id)}><img src={portrait(m.id)} alt="" loading="lazy"/>{nameFor(m.id)}</button>)}</div></details>
 <Discovery videos={videos} photos={photos} cards={objekts} ready={!status}/>
 <strong>{L("최애 피드","Favorite feed","推しフィード")}</strong>
 <div className="muTools"><label>{L('공개일 기준','Released since','公開日以降')} <input type="date" max={today} value={since} onChange={e=>{after(e.target.value);write('feed.since',e.target.value)}}/></label>
 {since&&<button className="muBtn" onClick={()=>{after('');write('feed.since','')}}>{all()} ×</button>}</div>
 <Tabs names={[L('미시청 SIGNAL','Unwatched SIGNAL','未視聴 SIGNAL'),'Photo','Objekt',L('직캠','Fancam','チッケム')]} active={kind} pick={pick}/>
 <p>{status?L('일부 데이터만 표시 중','Partial data','一部データを表示中'):L('최신순','Newest first','新着順')} · {rows.length}</p><Shelf key={since+kind+wav.favorites.join()} rows={rows}/></>
}
function Tabs({names,active,pick}:{names:string[],active:number,pick:(i:number)=>void}){
 return <div className="muTools">{names.map((s,i)=><button key={s} className="muBtn" aria-pressed={active===i} onClick={()=>pick(i)}>{s}</button>)}</div>
}
export default function Universe(){
 const [tab,pick]=useState(0),[open,expand]=useState(false)
 return <section className="mu"><button className="muTitle" aria-expanded={open} onClick={()=>expand(!open)}><span><small>WAV  /  01 — 05</small>My Universe</span><span>{open?'−':'＋'}</span></button>
 <Tabs names={['Feed',L('장면','Scenes','シーン'),'Objekt',L('케미','Pairs','ケミ'),'Recap']} active={open?tab:-1} pick={i=>{pick(i);expand(true)}}/>
 {open&&<Panel key={tab} tab={tab}/>}</section>
}
