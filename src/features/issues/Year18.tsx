import {useEffect,useMemo,useState} from 'react'
import {L,useLocal,storageWarning} from '../os/common'
import {members} from '../../data/catalog'
import {useToday,validDay} from '../../app/dates'
import {useFeed} from '../../data/DataSyncService'
import {useWav} from '../../app/wavState'
import {saveFile} from '../../app/export'
import {nameFor,recordText} from '../../i18n/records'
import {LazyImage} from '../../components/ui'
import type {MemberId} from '../../data/model'
import {useHaus} from '../haus/store'
import {clock,momentId,findSpot,slips,type Moment} from '../haus/moments'
import {link17,clock17,type Cue17} from '../desktop/model17'
import {combine,useVolume} from './personalLog'
import {transact,type Diary} from './privateAlbum'
import type {Artifact,Capsule} from './keeps18'
import {Durations} from './Report18'
import {shots} from './looks'
import {useRoll} from '../records/roll'
import './year18.css'

type Open=(id:string,m?:Moment)=>void
type Scene={id:string;label:string;m?:Moment;cue?:Cue17}
const path=(v:string)=>'#/media/all?video='+encodeURIComponent(v)
const rank=(obj:Record<string,number>)=>Object.entries(obj).sort((a,b)=>b[1]-a[1])
function Revisit({v,open}:{v:Scene;open:Open}){
 if(v.cue)return <a href={link17(v.cue)}>{v.label}</a>
 if(v.m&&findSpot(v.m))return <button onClick={()=>open('arena',v.m)}>{v.label}</button>
 return <span>{v.label}　{L('영상 없음','Unavailable','映像なし')}</span>
}
export function Artifacts18(){
 const today=useToday()
 const [data,change,err]=useLocal<Artifact[]>('items18',[])
 const [adding,form]=useState(false),[remove,ask]=useState('')
 const signed=L('사인 폴라','Signed Polaroid','サイン入りチェキ')
 const goods=L('굿즈','Merch','グッズ')
 return <div className="artifacts18">
 <div className="row18"><b>{L('내 소장품','Keepsakes','コレクション')} <span>{data.length}</span></b>
 <button aria-expanded={adding} disabled={data.length>=500} onClick={()=>form(!adding)}>{adding?L('취소','Cancel','キャンセル'):L('소장품 등록','Add item','追加')}</button></div>
 {adding&&<form onSubmit={ev=>{
  ev.preventDefault()
  const raw=new FormData(ev.currentTarget),get=(k:string)=>String(raw.get(k)||'').trim()
  if(!get('name')||!validDay(get('date'))||get('date')>today)return
  const row:Artifact={id:crypto.randomUUID(),name:get('name'),date:get('date'),member:get('member') as MemberId|'',kind:get('kind')==='signed'?'signed':'goods',concert:get('concert')}
  change([row,...data]);form(false)
 }}>
 <select name="kind" aria-label={L('종류','Type','種類')}><option value="signed">{signed}</option><option value="goods">{goods}</option></select>
 <select name="member" aria-label={L('멤버','Member','メンバー')}><option value="">tripleS</option>{members.map(m=><option key={m.id} value={m.id}>{m.id}　{nameFor(m.id)}</option>)}</select>
 <input maxLength={90} required name="name" placeholder={L('소장품 이름','Item name','名前')} aria-label={L('소장품 이름','Item name','名前')}/>
 <input name="date" type="date" required defaultValue={today} max={today} aria-label={L('소장일','Collected on','日付')}/>
 <input maxLength={110} name="concert" placeholder={L('함께 기록할 공연 (선택)','Concert (optional)','関連公演・任意')} aria-label={L('관련 공연','Concert','関連公演')}/>
 <button type="submit" className="hot">{L('저장','Save','保存')}</button>
 </form>}
 {err&&<p role="alert">{storageWarning()}</p>}
 {data.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(g=><div className="piece18" key={g.id}><div>
 <small>{g.date}　/　{g.kind==='signed'?signed:goods}　/　{g.member?nameFor(g.member):'tripleS'}</small>
 <strong>{g.name}</strong>{g.concert&&<span>{g.concert}</span>}</div>
 <button onClick={()=>{if(remove===g.id){change(data.filter(i=>i.id!==g.id));ask('')}else ask(g.id)}}>{remove===g.id?L('삭제 확인','Confirm','削除を確定'):L('삭제','Remove','削除')}</button></div>)}
 </div>
}
function Letter({scenes,open}:{scenes:Scene[];open:Open}){
 const today=useToday()
 const [capsule,seal,err]=useLocal<Capsule|null>('capsule18',null)
 const [remove,confirm]=useState(false)
 const [letter,type]=useState(''),[scene,pick]=useState(''),[date,onDate]=useState('2027-12-31')
 const ready=capsule&&today>=capsule.day
 const chosen=capsule&&scenes.find(v=>capsule.stage===v.id)
 return <section className="letter18">
 <small>2027　 /　 TIME CAPSULE</small>
 <h3>{L('내년의 나에게','To my future self','来年の私へ')}</h3>
 {capsule?<><p>{capsule.day}　KST　 /　{ready?L('도착한 편지','Delivered','届いた手紙'):L('열어 볼 날','Opens on','開封日')}</p>
 {ready&&<><p className="paper18">{capsule.text}</p>{chosen?<Revisit v={chosen} open={open}/>:null}</>}
 <button onClick={()=>{if(remove){seal(null);confirm(false);type('');pick('')}else confirm(true)}}>{remove?L('편지 삭제 확인','Confirm deletion','削除を確定'):L('편지 삭제','Delete letter','手紙を削除')}</button></>:
 today>'2027-12-31'?<p>2027　/　CLOSED</p>:<form onSubmit={e=>{
  e.preventDefault()
  if(letter.trim()&&validDay(date)&&date.startsWith('2027-')&&date>=today)seal({day:date,text:letter.trim(),stage:scene})
 }}>
 <textarea maxLength={1600} value={letter} required onChange={e=>type(e.target.value)} placeholder={L('올해 꼭 기억하고 싶은 순간은','A moment to remember','忘れたくない瞬間')} aria-label={L('편지','Letter','手紙')}/>
 <select value={scene} onChange={e=>pick(e.target.value)} aria-label={L('함께 남길 장면','Attach a scene','シーンを選ぶ')}>
 <option value="">{L('장면 고르기 (선택)','Attach a scene (optional)','シーンを選ぶ・任意')}</option>{scenes.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select>
 <label>{L('열어 볼 날','Open on','開封日')}　KST<input type="date" required min={today>'2027-01-01'?today:'2027-01-01'} max="2027-12-31" value={date} onChange={e=>onDate(e.target.value)}/></label>
 <button className="hot" disabled={!letter.trim()}>{L('편지 보관','Seal letter','手紙を保存')}</button></form>}
 <p>{L('편지는 이 기기와 JSON 백업에 암호화 없이 저장돼요','Letters are stored as plain text here and in your JSON backup','手紙は端末とJSONバックアップに平文で保存されます')}</p><p>{L('공유 카드에는 편지가 들어가지 않아요','Shared cards leave out your letter','共有カードには含まれません')}</p>
 {err&&<p role="alert">{storageWarning()}</p>}
 </section>
}
// The story card accepts only selected member IDs. No private media or free-form text crosses this boundary.
function Story(){
 const [chosen,pick]=useState<MemberId[]>([]),[preview,show]=useState(false),[error,warn]=useState(false)
 function create(){
  try{
   const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
   const c=canvas.getContext('2d')!
   c.fillStyle='#1c1a1c';c.fillRect(0,0,1080,1920)
   c.fillStyle='#d6b787';c.font='30px sans-serif';c.fillText('THE 24TH     /     ARCHIVE',85,208)
   c.fillRect(85,245,910,2);c.fillRect(85,1640,910,2)
   c.font='italic 150px Georgia, serif';c.fillText('MY 2026',78,466,910)
   c.font='italic 111px Georgia, serif';c.fillStyle='#fff6e6';c.fillText('with tripleS',85,612)
   const set=members.filter(m=>chosen.includes(m.id))
   set.forEach((m,i)=>{
    const y=805+Math.floor(i/3)*84,x=86+(i%3)*308
    c.fillStyle=m.color;c.beginPath();c.arc(x+10,y-10,10,0,Math.PI*2);c.fill()
    c.fillStyle='#f5ebdd';c.font='36px sans-serif';c.fillText(m.id+'  '+nameFor(m.id),x+37,y,250)
   })
   c.fillStyle='#d6b787';c.font='30px sans-serif';c.fillText('A YEAR WITH '+String(set.length).padStart(2,'0')+'    /    24',85,1716)
   canvas.toBlob(b=>{if(b)saveFile('MY-WAV-2026.png',b);else warn(true)},'image/png')
  }catch{warn(true)}
 }
 return <details className="story18">
 <summary>{L('스토리 카드 만들기','Create story card','ストーリーカードを作成')}　/　9:16</summary>
 <p>{L('선택한 멤버 이름과 번호만 카드에 넣어요','Only selected member names and numbers appear on the card','選んだメンバーの名前と番号だけを掲載します')}</p>
 <div className="cast18">{members.map(m=><button key={m.id} aria-pressed={chosen.includes(m.id)} onClick={()=>{show(false);pick(chosen.includes(m.id)?chosen.filter(id=>id!==m.id):[...chosen,m.id])}}>{m.id} {nameFor(m.id)}</button>)}</div>
 {preview&&<div className="proof18"><em>MY 2026 with tripleS</em><div>{members.filter(m=>chosen.includes(m.id)).map(m=><span key={m.id}>{m.id} {nameFor(m.id)}</span>)}</div></div>}
 <div className="row18"><button disabled={!chosen.length} onClick={()=>preview?create():show(true)}>{preview?L('PNG 저장','Save PNG','PNG 保存'):L('공개 내용 미리보기','Preview public fields','公開内容を確認')}</button>
 <a href="#/my/share">{L('공개 전시 링크 만들기','Create exhibit link','展示リンクを作成')}</a></div>
 {error&&<p role="alert">{L('이미지를 저장할 수 없어요','Image export failed','画像を保存できません')}</p>}
 </details>
}
export default function Year18({open,chapter,frameOnly=false}:{open:Open;chapter?:string|null;frameOnly?:boolean}){
 const home=useHaus(),wav=useWav(),log=useVolume()
 const [last,remember]=useLocal<number>('chapter18',0)
 const [index,view]=useState(chapter&&/^[0-3]$/.test(chapter)?Number(chapter):[0,1,2,3].includes(last)?last:0)
 const [picks]=useLocal<string[]>('prints17',[]),[cues]=useLocal<Cue17[]>('moments17',[])
 const [frame,hang,err]=useLocal('frame18','')
 const [diaries,load]=useState<Omit<Diary,'photos'>[]>([])
 const [failed,fail]=useState(false)
 const data=useFeed('archive').value,videos=useFeed('videos').value.items
 useEffect(()=>{
  let mounted=true
  void transact('read').then(rows=>{if(mounted)load(rows.map(({photos:_blobs,...row})=>row))}).catch(()=>{if(mounted)fail(true)})
  return ()=>{mounted=false}
 },[])
 const counts=useMemo(()=>combine(log,'2026'),[log])
 const {local}=useRoll()
 const pool=useMemo(()=>new Map([...shots,...local,...data.photos].map(p=>[p.id,p])),[data.photos,local])
 const images=(picks.length?picks:rank(counts.photos).map(([k])=>k)).flatMap(k=>{
  const p=pool.get(k)
  return p?.image&&!p.unavailable?[p]:[]
 }).slice(0,24)
 const moments=[...new Map([...slips(home),...diaries.flatMap(page=>page.stages)].map(m=>[momentId(m),m])).values()]
 const scenes:Scene[]=[...moments.map(m=>({m,id:momentId(m),label:clock(m.seconds)+'　'+m.title+'　/　'+m.seat})),
  ...cues.map(cue=>({cue,id:'replay:'+cue.key,label:clock17(cue.at)+'　'+cue.title+'　/　'+cue.ids.length+' CAM'}))]
 const featured=scenes.find(v=>v.id===frame)
 const framed=featured&&<div className="feature18"><small>HAUS　 /　 ON MY WALL</small><Revisit v={featured} open={open}/></div>
 if(frameOnly)return <>{framed}<button onClick={()=>open('frame18')}>{L('액자에 걸 장면 고르기','Choose a scene for this frame','額縁のシーンを選ぶ')}</button></>
 const initial=[...Object.values(wav.owned),...Object.values(wav.saved),...Object.values(wav.watched),...diaries.map(d=>d.date),...moments.map(m=>m.date)].filter(validDay).sort()[0]
 const total=Object.values(wav.owned).filter(d=>d.startsWith('2026')).length
 const top=rank(counts.people).slice(0,4)
 const movieMap=new Map(videos.map(v=>[v.id,v]))
 const featuredVideos=rank(counts.videos).flatMap(([id,n])=>{const v=movieMap.get(id);return v&&!v.unavailable?[{v,n}]:[]})
 const sections=[L('첫 기록','First','最初'),L('사진과 영상','Rewind','写真と動画'),L('공연과 소장품','Concerts','公演とグッズ'),L('편지','Letter','手紙')]
 function go(n:number){view(n);remember(n);document.querySelector('.hsSheet')?.scrollTo(0,0)}
 return <div className="year18">
 <div className="chapters18">{sections.map((title,n)=><button key={title} aria-pressed={index===n} onClick={()=>go(n)}><small>0{n+1}</small>{title}</button>)}</div>
 {index===0&&<>
 <div className="cover18"><small>THE 24TH　 /　 PRIVATE</small><strong>MY 2026<br/><i>with tripleS</i></strong>
 <span>{wav.since?L('입덕일','Fan since','ファンになった日'):initial?L('처음 남긴 기록','First dated record','最初の日付記録'):L('아직 남겨 둔 기록이 없어요','Ready for your first entry','最初の記録を待っています')}　{wav.since||initial}</span></div>
 {framed}
 <Durations period="2026"/>
 <a href="#/my?volume=2026">MY WAV REPORT</a>
 </>}
 {index===1&&<>
 <h3>{L('자주 본 장면','Most opened','何度も見たシーン')}</h3>
 <div className="row18">{top.map(([id,n])=><a href={'#/members/'+id} key={id}>{id} {nameFor(id as MemberId)}　× {n}</a>)}</div>
 {['MV','SIGNAL'].map(k=>{
  const item=featuredVideos.find(({v})=>k==='MV'?v.catalogGenre==='mv':v.kind==='signal')
  return item?<a className="feature18" key={k} href={path(item.v.id)}>{k}　/　{recordText(item.v.title)}　× {item.n}</a>:null
 })}
 <div className="row18"><button onClick={()=>open('prints18')}>{L('사진 고르기','Curate photos','写真を選ぶ')}　{images.length}/24</button><a href="#/home/replay">STAGE REPLAY</a></div>
 <div className="prints18">{images.map(p=><a key={p.id} href={'#/archive/search?type=photo&record='+encodeURIComponent(p.id)}><LazyImage src={p.image} alt={recordText(p.title)}/></a>)}</div>
 <Story/>
 </>}
 {index===2&&<>
 <h3>{L('다시 앉고 싶은 자리','Back to my seat','もう一度あの席へ')}</h3>
 <div className="row18"><a href="#/my/memories">{L('공연 일기','Diary','公演日記')}　{diaries.length}</a><button onClick={()=>open('arena')}>{L('공연장 열기','Open arena','会場へ')}</button>
 <a href="#/objekt/owned">2026 Objekt {total}</a></div>
 {diaries.map(d=><p key={d.key}>{d.date}　{d.title}　{d.seat}</p>)}
 {failed&&<small>{L('공연 일기를 읽을 수 없어요','Diary unavailable','日記を開けません')}</small>}
 {framed}
 {!scenes.length&&<p>{L('공연장이나 STAGE REPLAY에서 저장한 장면을 내 방에 걸 수 있어요','Save a moment at the arena or in Stage Replay to frame it here','会場や STAGE REPLAY で保存したシーンを飾れます')}</p>}
 {scenes.map(v=><div className="piece18" key={v.id}><Revisit v={v} open={open}/>
 <button aria-pressed={v.id===frame} onClick={()=>hang(v.id===frame?'':v.id)}>{v.id===frame?L('내리기','Unframe','外す'):L('액자에 걸기','Frame','飾る')}</button></div>)}
 {err&&<p role="alert">{storageWarning()}</p>}
 <Artifacts18/>
 </>}
 {index===3&&<Letter scenes={scenes} open={open}/>}
 <div className="row18 flip18"><button onClick={()=>go((index+3)%4)}>{sections[(index+3)%4]}</button><small>{index+1}　/　4</small><button onClick={()=>go((index+1)%4)}>{sections[(index+1)%4]}</button></div>
 </div>
}
