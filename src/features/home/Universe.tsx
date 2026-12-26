import PairMap from '../chemistry/PairMap'
import {secretBase} from '../../data/secretBase'
import {identity,rankVideos,updateLedger} from './discovery'
import {useRef,useDeferredValue,useEffect,useMemo,useState} from 'react'
import {useWav,toggleFavorite} from '../../app/wavState'
import {validDay,useToday} from '../../app/dates'
import {href} from '../../app/routes'
import {saveFile} from '../../app/export'
import {members,releases} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import type {MemberId,Video,Photo,Objekt} from '../../data/model'
import {nameFor,recordText} from '../../i18n/records'
import {ActivityLine,PhotoCard,PhotoModal,VideoCard,VideoModal,inHistory} from '../../components/Cards'
import {ObjektCard,ObjektModal} from '../objekt/ObjektCards'
import {cueStore,type Cue} from '../os/cues'
import {CopyLink,useLocal,L,normalize,portrait,useJson,read,write} from '../os/common'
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
function Highlight({text,terms}:{text:string;terms:string[]}){
 const lower=text.toLowerCase(),ranges=Array<boolean>(text.length).fill(false)
 for(const word of terms){
  const q=word.toLowerCase()
  if(!q)continue
  for(let i=lower.indexOf(q);i>=0;i=lower.indexOf(q,i+q.length))ranges.fill(true,i,i+q.length)
 }
 const out=[]
 for(let i=0;i<text.length;){
  let j=i+1
  while(j<text.length&&ranges[j]===ranges[i])j++
  out.push(ranges[i]?<mark key={i}>{text.slice(i,j)}</mark>:text.slice(i,j));i=j
 }
 return <>{out}</>
}
function Scenes({videos}:{videos:Video[]}){
 const chapters=useJson<Cue[]>('data/os/chapters.json',[])
 const [local,set]=useState<Cue[]>([]),[query,search]=useState(''),[signal,limit]=useState(true),[active,play]=useState<Cue>(),[max,more]=useState(15),[error,fail]=useState(false)
 const [ids,choose]=useState<MemberId[]>([]),[kind,filter]=useState('all')
 const [marks,save,saveError]=useLocal<Cue[]>('scene.marks.1',[])
 const deferred=useDeferredValue(query)
 const terms=deferred.trim().split(/\s+/).filter(Boolean).slice(0,12)
 const words=terms.map(normalize)
 useEffect(()=>{cueStore().then(set).catch(()=>fail(true))},[])
 const index=useMemo(()=>new Map(videos.map(v=>[v.id,{v,text:normalize([v.title,recordText(v.title),...v.members.flatMap(id=>[id,nameFor(id)])].join(' '))}])),[videos])
 const points=useMemo(()=>local.concat(chapters).filter(c=>index.has(c.video)&&Number.isFinite(c.sec)&&c.sec>=0&&typeof c.text==='string').map(c=>({c,text:normalize(c.text)})),[index,local,chapters])
 const covered=useMemo(()=>new Set(points.filter(x=>x.c.kind==='sub').map(x=>x.c.video)),[points])
 const scope=useMemo(()=>videos.filter(v=>(!signal||v.kind==='signal')&&ids.every(id=>v.members.includes(id))),[signal,ids,videos])
 const allowed=useMemo(()=>new Set(scope.map(v=>v.id)),[scope])
 const hits=useMemo(()=>{
  if(kind==='missing')return []
  const pool=kind==='saved'?marks.map(c=>({c,text:normalize(c.text)})):points
  return pool.filter(({c,text})=>allowed.has(c.video)&&(kind==='all'||kind==='saved'||kind===c.kind)&&words.every(w=>text.includes(w)||index.get(c.video)!.text.includes(w)))
 },[allowed,kind,marks,points,index,deferred])
 const missing=scope.filter(v=>!covered.has(v.id))
 const gaps=kind==='missing'?missing.filter(v=>words.every(w=>index.get(v.id)!.text.includes(w))):[]
 const film=active&&index.get(active.video)?.v
 const key=(c:Cue)=>c.video+':'+c.sec
 const marked=new Set(marks.map(key))
 const count=kind==='missing'?gaps.length:hits.length
 const types:Record<string,string>={all:L('전체','All','すべて'),sub:L('자막','Subtitles','字幕'),chapter:L('챕터','Chapters','チャプター'),note:L('메모','Notes','メモ'),saved:L('북마크','Bookmarks','保存'),missing:L('자막 미등록','Missing subtitles','字幕なし')}
 return <><div className="muTools"><input type="search" maxLength={160} aria-label="Scene search" value={query} placeholder={L('멤버 + 대사 또는 제목','Member + dialogue or title','メンバー＋セリフ・タイトル')} onChange={e=>{search(e.target.value);more(15)}}/><label><input type="checkbox" checked={signal} onChange={()=>{limit(!signal);more(15)}}/> SIGNAL</label>
 <a href={href('home','os',{},'scenes')}>{L('자막·메모 추가','Import subtitles or notes','字幕・メモ追加')} ↗</a></div>
 <details><summary>{L('모두 함께 태그된 영상','Videos tagged with all','全員のタグを含む動画')} · {ids.map(x=>nameFor(x)).join(' × ')||all()}</summary>
 <div className="muTools">{members.map(({id})=><button className="muBtn" key={id} aria-pressed={ids.includes(id)} onClick={()=>{choose(ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);more(15)}}>{nameFor(id)}</button>)}<button className="muBtn" onClick={()=>choose([])}>{all()}</button></div></details>
 <p>{L('자막 등록 영상','Videos with subtitles','字幕登録動画')} · {scope.length-missing.length} / {scope.length}</p>
 <progress max={scope.length||1} value={scope.length-missing.length}/>
 <div className="muTools">{Object.entries(types).map(([k,label])=><button className="muBtn" key={k} aria-pressed={kind===k} onClick={()=>{filter(k);more(15)}}>{label}</button>)}</div>
 <small aria-live="polite">{types[kind]} · {count}</small>
 {(error||saveError)&&<p role="alert">{L('기기 저장소를 확인해 주세요','Check device storage','ストレージを確認してください')}</p>}
 {!count&&<p>{L('결과가 없어요. 필터를 변경하거나 등록한 자막·메모를 확인하세요.','No matches. Check filters or imported tracks.','該当なし。条件や字幕を確認してください。')}</p>}
 {gaps.slice(0,max).map(v=><a className="muLine" key={v.id} href={href('home','os',{film:v.id},'scenes')}><span><Highlight terms={terms} text={recordText(v.title)}/><small>{v.date} · {v.id}</small></span>＋</a>)}
 {hits.slice(0,max).map(({c},i)=><div className="muCue" key={key(c)+i}><button className="muLine" onClick={()=>play(c)}><b>{Math.floor(c.sec/60)}:{String(c.sec%60).padStart(2,'0')}</b><span><Highlight terms={terms} text={c.text}/><small>{types[c.kind]} · <Highlight terms={terms} text={recordText(index.get(c.video)!.v.title)}/></small></span></button>
 <div className="muTools"><button className="muBtn" aria-pressed={marked.has(key(c))} onClick={()=>save(marked.has(key(c))?marks.filter(x=>key(x)!==key(c)):[c,...marks])}>{marked.has(key(c))?'★':'☆'} {types.saved}</button><CopyLink url={'https://www.youtube.com/watch?v='+c.video+'&t='+Math.floor(c.sec)+'s'}/></div></div>)}
 {count>max&&<button className="muBtn" onClick={()=>more(max+20)}>+ {Math.min(20,count-max)}</button>}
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
 const [theme,paint]=useState(0),[slide,move]=useState(0),[peer,enter]=useState('')
 const colors=[['#392948','#14121d','#fff6ea','#efc49c'],['#f8efdc','#f2d1b7','#29221e','#8c462f'],['#123e54','#071f31','#eefffd','#77e4cd']][theme]
 const [from,to,ink,accent]=colors
 const code='WAV1-'+wav.favorites.map(x=>x.slice(1)).join('.')
 const theirs=peer.trim().toUpperCase().replace(/^WAV1-/,'').split('.').map(s=>'S'+s)
 const valid=/^WAV1-/i.test(peer.trim())&&theirs.length<=24&&new Set(theirs).size===theirs.length&&theirs.every(id=>members.some(m=>m.id===id))
 const common=wav.favorites.filter(id=>theirs.includes(id))
 const percent=Math.round(common.length*100/new Set([...theirs,...wav.favorites]).size)
 const names=['OVERVIEW','WATCH','COLLECTION','TOP TAGS']
 const info=[labels.map((s,i)=>[s,String(counts[i])]),[[labels[0],String(counts[0])],[labels[1],String(counts[1])],['SecretBase',String(seen.filter(secretBase).length)],['SIGNAL',String(seen.filter(v=>v.kind==='signal').length)]],[[labels[2],String(counts[2])],[labels[3],String(counts[3])]],top.map(x=>[x.id+'  '+nameFor(x.id),String(x.n)])][slide]
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const g=canvas.current?.getContext('2d')
  if(!g)return
  const bg=g.createLinearGradient(0,0,1080,1920);bg.addColorStop(0,from);bg.addColorStop(1,to)
  g.fillStyle=bg;g.fillRect(0,0,1080,1920)
  g.strokeStyle=accent;g.globalAlpha=.17
  for(let i=0;i<24;i++){g.beginPath();g.ellipse(954,430,360,108,i*Math.PI/24,0,Math.PI*2);g.stroke()}
  g.globalAlpha=1
  function line(s:string,y:number,size:number,color=ink){if(!g)return;g.fillStyle=color;g.font=size+'px sans-serif';g.fillText(s,84,y,908)}
  line('THE 24TH     /     WAV RECAP',132,32)
  line('0'+(slide+1)+'    /    04',350,46,accent)
  line(names[slide],527,122)
  line(period||'ALL TIME',632,61,accent)
  if(!info.length)line(L('시청 태그 기록 없음','No viewing tags','視聴タグなし'),1000,48)
  info.forEach(([s,n],i)=>{const y=900+i*205;line(s,y,46);g.fillStyle=accent;g.textAlign='right';g.font='94px Georgia';g.fillText(n,990,y,315);g.textAlign='left';g.fillRect(86,y+48,904,2)})
  line('tripleS     ×     WAV',1800,34)
 })
 function poster(){
  fail(false)
  try{canvas.current?.toBlob(blob=>{if(blob)saveFile('WAV-'+(period||'all')+'-'+names[slide]+'.png',blob);else fail(true)})}catch{fail(true)}
 }
 return <><div className="muTools"><select aria-label="Period" value={period} onChange={e=>choose(e.target.value)}><option value="">{all()}</option>{periods.map(p=><option key={p}>{p}</option>)}</select><button className="muBtn" onClick={poster}>↓ PNG · 9:16</button></div>
 <div className="wavSplit"><canvas ref={canvas} width="1080" height="1920" style={{width:'100%',maxWidth:340,margin:'auto',borderRadius:16}} aria-label={names[slide]}/>
 <div><Tabs names={['Plum','Paper','Ocean']} active={theme} pick={paint}/>
 <Tabs names={names} active={slide} pick={move}/>
 <div className="muTools"><button className="muBtn" onClick={()=>move((slide+3)%4)}>←</button>{slide+1} / 4<button className="muBtn" onClick={()=>move((slide+1)%4)}>→</button></div>
 <small>{info.map(x=>x.join(' · ')).join(' / ')}</small></div></div>
 <details><summary>{L('친구와 최애 취향 비교','Compare favorites','推しの一致度')}</summary>
 {wav.favorites.length?<><small>{L('현재 최애 번호만 포함 · 공통 인원 ÷ 양쪽 전체 고유 인원','Favorite IDs only · shared divided by distinct members','現在の推し番号のみ・共通人数÷合計人数（重複除外）')}</small>
 <div className="muTools"><input type="search" readOnly aria-label="My WAV code" value={code} onFocus={e=>e.target.select()}/><CopyLink url={code}/></div>
 <div className="muTools"><input type="search" maxLength={80} aria-label="Friend WAV code" placeholder="WAV1-12.20" value={peer} onChange={e=>enter(e.target.value)}/></div>
 {peer&&(valid?<p>{percent}% · {common.map(x=>nameFor(x)).join(' / ')||'—'}</p>:<p>{L('코드를 확인해 주세요','Check the code','コードを確認してください')}</p>)}</>:<p>{L('Feed에서 최애를 선택해 주세요','Select favorites in Feed','Feedで推しを選択')}</p>}</details>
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
function Network({videos,photos}:{videos:Video[],photos:Photo[]}){
 const wav=useWav()
 const [id,focus]=useState<MemberId>(wav.favorites[0]||'S01'),[pair,compare]=useState<MemberId>(),[year,choose]=useState(''),[kind,pick]=useState(0)
 const data=useMemo(()=>[...videos,...photos].filter(r=>r.members.length>1&&r.members.length<24&&(kind===0||((r.kind==='photo')===(kind===1)))),[videos,photos,kind])
 const years=[...new Set(data.flatMap(x=>x.date?[x.date.slice(0,4)]:[]))].sort()
 const base=data.filter(x=>x.members.includes(id))
 const scope=base.filter(x=>!year||x.date?.startsWith(year))
 const rank=members.filter(m=>m.id!==id).map(m=>({id:m.id,n:scope.filter(r=>r.members.includes(m.id)).length})).sort((a,b)=>b.n-a.n)
 const other=pair||rank[0].id
 const selected=base.filter(x=>x.members.includes(other))
 const rows=scope.filter(x=>x.members.includes(other)).sort(newest)
 const trend=years.map(y=>({y,n:selected.filter(x=>x.date?.startsWith(y)).length}))
 const max=Math.max(1,...trend.map(x=>x.n))
 const nodes=rank.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(({id,n},i)=>{
  const t=2*Math.PI*i/23-Math.PI/2
  return {id,n,x:50+43*Math.cos(t),y:50+43*Math.sin(t)}
 })
 return <><PairMap videos={videos} left={id} right={other} onPick={(a,b)=>{focus(a);compare(b)}}/><div className="muTools"><select aria-label="First member" value={id} onChange={e=>{focus(e.target.value as MemberId);compare(undefined)}}>{options()}</select>×<select aria-label="Second member" value={other} onChange={e=>compare(e.target.value as MemberId)}>{rank.map(x=><option key={x.id} value={x.id}>{nameFor(x.id)} · {x.n}</option>)}</select></div>
 <Tabs names={[all(),'Photo','Video']} active={kind} pick={pick}/>
 <small>{L('공동 태그 기준 · 24인 단체 제외 · 연도별 집계는 날짜가 있는 기록만 포함','Shared tags · Full group excluded · Dated entries only for years','共通タグ・全員分を除く・年別は日付のある記録のみ')}</small>
 <div className="wavSplit"><div className="wavOrbit"><svg viewBox="0 0 100 100" aria-hidden>{nodes.map(m=><line key={m.id} x1="50" y1="50" x2={m.x} y2={m.y} stroke={m.id===other?'#d99459':'currentColor'} strokeWidth={m.id===other?1.2:.15+.6*m.n/(rank[0].n||1)} opacity={m.id===other?1:m.n?.26:.07}/>)}</svg>
 <img src={portrait(id)} alt={nameFor(id)}/>{nodes.map(m=><button key={m.id} title={nameFor(m.id)+' · '+m.n} aria-label={nameFor(m.id)+' '+m.n} aria-pressed={m.id===other} style={{left:m.x+'%',top:m.y+'%'}} onClick={()=>compare(m.id)}>{m.id}</button>)}</div>
 <div><h3>{nameFor(id)} × {nameFor(other)}</h3>
 <button className="muBtn" aria-pressed={!year} onClick={()=>choose('')}>{all()} · {selected.length}</button>
 {trend.map(({y,n})=><button key={y} className="muBar" aria-pressed={year===y} onClick={()=>{compare(other);choose(year===y?'':y)}}><span>{y}</span><i style={{width:100*n/max+'%'}}/><b>{n}</b></button>)}
 <p>TOP 5 · {year||all()}</p>
 {rank.slice(0,5).map(x=><button key={x.id} onClick={()=>compare(x.id)} className="muBar" aria-pressed={other===x.id}><span>{nameFor(x.id)}</span><i style={{width:100*x.n/(rank[0].n||1)+'%'}}/><b>{x.n}</b></button>)}</div></div>
 <p>{nameFor(id)} × {nameFor(other)} · {year||all()} · {rows.length}</p><Shelf key={id+other+kind+year} rows={rows}/></>
}

function Secret({videos}:{videos:Video[]}){
 const wav=useWav()
 const [who,set]=useState(''),[season,choose]=useState(0),[unseen,toggle]=useState(false)
 const base=videos.filter(secretBase).filter(v=>!season||(/season\s*2\b/i.test(v.title)?2:1)===season)
 const filtered=base.filter(v=>!who||(who==='fav'?v.members.some(x=>wav.favorites.includes(x)):v.members.some(x=>x===who)))
 const left=filtered.filter(v=>!inHistory(v,wav.watched))
 const rows=unseen?left:filtered
 return <><h3>SecretBase</h3><Tabs names={[all(),L('초기·시즌 미표기','Original / unmarked','初期・表記なし'),'Season 2']} active={season} pick={choose}/>
 <div className="muTools"><select aria-label="SecretBase member" value={who} onChange={e=>set(e.target.value)}><option value="">{all()}</option>{!!wav.favorites.length&&<option value="fav">{L('최애','Favorites','推し')}</option>}{options()}</select>
 <label><input type="checkbox" checked={unseen} onChange={()=>toggle(!unseen)}/> {L('미시청','Unwatched','未視聴')} · {left.length}</label></div>
 <div className="sbPeople">{members.map(({id})=><button key={id} aria-pressed={who===id} onClick={()=>set(who===id?'':id)}><img src={portrait(id)} loading="lazy" alt=""/><span>{nameFor(id)}<small>{id} · {base.filter(v=>v.members.includes(id)).length}</small></span></button>)}</div>
 <p>{L('등록된 공식 영상','Indexed official videos','登録済み公式動画')} · {rows.length}</p>
 <Shelf key={who+season+String(unseen)} rows={rows}/></>
}

function Timeline({videos,photos,cards}:{videos:Video[],photos:Photo[],cards:Objekt[]}){
 const today=useToday(),events=useFeed('latest').value.events
 const [date,set]=useState(today),[mode,pick]=useState(2),[who,focus]=useState(''),[kind,select]=useState(0)
 const from=mode===0?date:mode===1?date.slice(0,7)+'-01':''
 const dates=useMemo(()=>[...new Set([...videos,...photos,...cards,...events,...releases].flatMap(x=>validDay(x.date)&&x.date<=today?[x.date]:[]))].sort(),[videos,photos,cards,events,today])
 const prior=dates.filter(d=>d<date).at(-1),next=dates.find(d=>d>date)
 const visible=members.filter(m=>m.reveal<=date)
 const active=visible.some(m=>m.id===who)?who:''
 const within=(x:{date?:string})=>validDay(x.date)&&x.date>=from&&x.date<=date
 const include=(x:Row)=>within(x)&&(!active||x.members.some(id=>id===active))
 const groups=[videos.filter(include),photos.filter(include).sort(newest),cards.filter(include).sort(newest)]
 const albums=releases.filter(within).sort((a,b)=>b.date.localeCompare(a.date))
 const activity=events.filter(within).sort((a,b)=>b.date.localeCompare(a.date))
 const update=(d:string)=>{if(validDay(d)&&d<=today){set(d);if(!members.some(m=>m.id===who&&m.reveal<=d))focus('')}}
 return <><div className="muTools"><button className="muBtn" disabled={!prior} onClick={()=>prior&&update(prior)}>←</button>
 <input type="date" aria-label="Archive date" max={today} value={date} onChange={e=>update(e.target.value)}/>
 <button className="muBtn" disabled={!next} onClick={()=>next&&update(next)}>→</button>
 <button className="muBtn" onClick={()=>update(today)}>{L('오늘','Today','今日')}</button>
 <select aria-label="Release" value="" onChange={e=>update(e.target.value)}><option value="" disabled>{L('발매일로 이동','Go to release','発売日に移動')}</option>{releases.filter(r=>validDay(r.date)&&r.date<=today).map(r=><option key={r.id} value={r.date}>{r.date} · {recordText(r.title)}</option>)}</select></div>
 <Tabs names={[L('당일','Day','当日'),L('월초부터','Month to date','月初から'),L('이날까지','Through date','累計')]} active={mode} pick={pick}/>
 <div className="rewindHero"><small>TIME MACHINE　/　{from||'ORIGIN'} — {date}</small><h3>{visible.length} / 24　{L('공개 멤버','Revealed','公開済み')}</h3>
 <div className="rewindCast">{members.map(m=><button key={m.id} disabled={m.reveal>date} title={m.reveal>date?m.id:nameFor(m.id)} aria-pressed={active===m.id} onClick={()=>focus(active===m.id?'':m.id)}>{m.id}</button>)}</div>
 <small>{L('멤버 번호로 영상·사진·Objekt를 필터링해요. 날짜 미상 자료는 제외해요.','Select a member to filter media and cards. Undated records excluded.','番号で動画・写真・カードを絞り込み。日付不明は除外。')}</small></div>
 <div className="muTools"><button className="muBtn" onClick={()=>focus('')}>{active?nameFor(active as MemberId)+' ×':all()}</button>
 {!!groups[0].length&&<a className="muBtn" href={href('media','tv',{custom:'1',cast:active,from,to:date,old:'1'})}>▶ WAV TV</a>}
 <a href={href('home','os',{date,through:mode===2?'1':'0'},'time')}>{L('해당일 기록실','Date archive','日付別記録')} ↗</a></div>
 <Tabs names={['Video','Photo','Objekt',L('음반','Releases','音盤'),L('일정','Events','日程')].map((x,i)=>x+' · '+[...groups,albums,activity][i].length)} active={kind} pick={select}/>
 {kind<3?<Shelf key={date+mode+active+kind} rows={groups[kind]}/>:kind===3?albums.map(r=><a className="muLine" href={r.source} target="_blank" rel="noreferrer" key={r.id}><span>{recordText(r.title)}<small>{r.artist} · {r.date}</small></span>↗</a>):activity.map(r=><ActivityLine item={r} key={r.id}/>)}
 {kind>=3&&!(kind===3?albums:activity).length&&<p>{L('해당 기간에 기록이 없어요.','No records in this range.','この期間の記録はありません。')}</p>}</>
}

function Panel({tab}:{tab:number}){
 const wav=useWav(),a=useFeed('archive'),v=useFeed('videos')
 const videos=useMemo(()=>[...v.value.items].sort(newest),[v.value])
 const [kind,pick]=useState(0),[season,change]=useState(''),[klass,grade]=useState(''),[filter,set]=useState('')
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
 const extras=group.reduce((n,x)=>n+(wav.copies?.[x.id]||1)-1,0)
 const lookup=new Map(group.map(x=>[x.id,x]))
 const changes=(wav.changes||[]).filter(x=>lookup.has(x.id))
 const rows=group.filter(r=>kind===0?!wav.owned[r.id]:kind===1?wav.wish[r.id]&&!wav.owned[r.id]:kind===3?(wav.copies?.[r.id]||1)>1:wav.owned[r.id]).sort(newest)
 return <><div className="muTools"><select aria-label="Member" value={filter} onChange={e=>set(e.target.value)}><option value="">{all()}</option>{options()}</select>
 <select aria-label="Season" value={season} onChange={e=>change(e.target.value)}><option value="">Season · {all()}</option>{[...new Set(objekts.map(x=>x.season))].map(s=><option key={s}>{s}</option>)}</select>
 <select aria-label="Class" value={klass} onChange={e=>grade(e.target.value)}><option value="">Class · {all()}</option>{[...new Set(objekts.map(x=>x.klass))].map(s=><option key={s}>{s}</option>)}</select></div>
 <p>{L('소장','Owned','所持')} {owned} / {group.length} · {group.length?(100*owned/group.length).toFixed(1)+'%':'—'}</p><progress max={group.length||1} value={owned}/>
 <Tabs names={[L('미보유','Missing','未所持'),L('미보유 위시','Wanted','未所持の希望'),L('소장','Owned','所持'),L('중복','Duplicates','重複'),L('수량 기록','History','履歴')]} active={kind} pick={pick}/><div className="muTools"><span>{L('총 수량','Total copies','合計')} {owned+extras} · {L('여분','Extra','余分')} {extras}</span><a href={href('my','trade')}>{L('교환 매칭','Match trades','交換候補')} ↗</a></div>
 {kind===4?<><small>{L('수량 변경 기록 · 최근 300건 기준','Based on last 300 changes','直近300件の変更履歴')} · {changes.length}</small>
 {changes.map((x,i)=><div key={i} className="muLine"><span>{recordText(lookup.get(x.id)!.title)}<small>{new Date(x.at).toLocaleString()}</small></span><b>{x.before} → {x.after}</b></div>)}</>:<Shelf key={[filter,season,klass,kind].join()} rows={rows}/>}</>
 }
 if(tab===3)return <Network videos={videos} photos={photos}/>
 if(tab===6)return <Timeline videos={videos} photos={photos} cards={objekts}/>
 if(tab===5)return <Secret videos={videos}/>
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
 return <section className="mu"><button className="muTitle" aria-expanded={open} onClick={()=>expand(!open)}><span><small>WAV  /  01 — 07</small>My Universe</span><span>{open?'−':'＋'}</span></button>
 <Tabs names={['Feed',L('장면','Scenes','シーン'),'Objekt',L('케미','Pairs','ケミ'),'Recap','SecretBase',L('타임머신','Time Machine','タイムマシン')]} active={open?tab:-1} pick={i=>{pick(i);expand(true)}}/>
 <a className="muBtn" style={{display:"inline-flex",alignItems:"center",marginBottom:12}} href={href("media","tv",{custom:"1"})}>▶ WAV TV</a>
 {open&&<Panel key={tab} tab={tab}/>}</section>
}
