import {Deck} from './Daily176'
import {uniquePhotos} from './Selection17'
import {useMemo,useState} from 'react'
import type {Annex} from './annex17'
import {records,recordCover} from './collection'
import {L,storageWarning,useLocal} from '../os/common'
import {useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {useWav} from '../../app/wavState'
import {useHaus} from './store'
import {nameFor,recordText} from '../../i18n/records'
import {useMoment} from '../records/resume'
import {albumUrl,editionUrl} from '../issues/model'
import type {Tune} from './Room'
import type {MemberId} from '../../data/model'
import {useRoll} from '../records/roll'
import {LazyImage} from '../../components/ui'
import {link17,type Cue17} from '../desktop/model17'
type Open=(id:string)=>void
function Music({open}:{open:Open}){
 const [kept,toggle,err]=useLocal<string[]>('sleeves17',[])
 return <><div className="hsRow"><a href="#/archive/discography">{L('디스코그래피','Discography','作品一覧')} ↗</a><button onClick={()=>open('storage')}>{L('수장고','Collections','収蔵庫')}</button></div>
 <p>{L('재킷을 열면 수록곡과 연결된 영상을 볼 수 있어요','Open a sleeve for tracks and linked videos','ジャケットから収録曲と関連映像を開けます')}</p>
 <p>{L('최근 선택한 여섯 장을 수장고에 진열해요','Your last six picks are displayed in Collections','最近選んだ6枚を収蔵庫に飾ります')}</p>
 <div className="files17">{records.slice().reverse().map(r=><div key={r.id}>
 <button onClick={()=>open('album-'+r.id)}><img src={recordCover(r.id)} loading="lazy" alt=""/>{r.title}</button>
 <button aria-pressed={kept.includes(r.id)} onClick={()=>toggle(kept.includes(r.id)?kept.filter(id=>id!==r.id):[r.id,...kept])}>{kept.includes(r.id)?L('진열 중','Displayed','展示中'):L('수장고에 진열','Display','展示する')}</button>
 </div>)}</div>{err&&<p>{storageWarning()}</p>}</>
}
function Prints({open}:{open:Open}){
 const {favorites}=useWav()
 const [id,choose]=useState<MemberId>(favorites[0]||'S21')
 const shots=useFeed('archive').value.photos
 const roll=useRoll()
 const [picks,keep,err]=useLocal<string[]>('prints17',[])
 const [review,read]=useState(false)
 const [cap,more]=useState(12)
 const [only,filter]=useState(false)
 const [page,turn]=useState(0)
 const [caption,rename,notSaved]=useLocal('studioTitle17','')
 const pool=useMemo(()=>uniquePhotos(roll.local,shots),[roll.local,shots])
 const selected=picks.map(k=>pool.get(k)).filter(p=>!!p)
 const list=review?selected:Array.from(pool.values()).filter(p=>only?roll.ids.includes(p.sameAs||p.id):p.members.includes(id))
 const start=Math.max(0,Math.min(page,Math.floor((selected.length-1)/2)*2))
 function swap(k:string,step:number){
  const n=picks.indexOf(k),target=n+step
  if(n<0||target<0||target>=picks.length)return
  const copy=picks.slice()
  copy.splice(target,0,...copy.splice(n,1));keep(copy);turn(Math.floor(target/2)*2)
 }
 return <><div className="hsRow">
 <select value={id} aria-label={L('화보 멤버','Member','メンバー')} onChange={e=>{choose(e.target.value as MemberId);more(12);read(false);filter(false)}}>{members.map(m=><option value={m.id} key={m.id}>{m.id} {nameFor(m.id)}</option>)}</select>
 <button onClick={()=>{filter(!only);read(false)}} aria-pressed={only&&!review}>{L('사진첩','My photos','アルバム')}</button>
 <button aria-pressed={review} onClick={()=>read(!review)}>{L('내 셀렉션','Selection','選択')} {picks.length}/12</button></div>
 <p>{L('이 기기에만 보관해요　앞 세 장은 작업실에 전시돼요','Saved on this device　The first three appear on the studio wall','端末内に保存し、最初の3枚をスタジオに飾ります')}</p>
 {review&&selected.length>0&&<section className="spread17">
 <input maxLength={40} value={caption} aria-label={L('화보 제목','Issue title','写真集の名前')} placeholder="THE 24TH　 /　MY SELECTION" onChange={e=>rename(e.target.value)}/>
 <div>{selected.slice(start,start+2).map((p,n)=><div key={p.id}>
 <LazyImage src={p.high||p.original||p.image} backup={p.image} alt={recordText(p.title)}/>
 <div className="hsRow"><button onClick={()=>swap(p.id,-1)} disabled={picks.indexOf(p.id)===0} aria-label={L('앞으로','Earlier','前へ')}>←</button>
 <span>{String(n+start+1).padStart(2,'0')}</span>
 <button onClick={()=>swap(p.id,1)} disabled={picks.indexOf(p.id)===picks.length-1} aria-label={L('뒤로','Later','後へ')}>→</button></div>
 </div>)}</div>
 {selected.length>2&&<div className="hsRow"><button disabled={start===0} onClick={()=>turn(start-2)}>{L('이전 면','Previous','前のページ')}</button>
 <span>{1+start/2} / {Math.ceil(selected.length/2)}</span><button disabled={start+2>=selected.length} onClick={()=>turn(start+2)}>{L('다음 면','Next','次のページ')}</button></div>}
 </section>}
 {review&&selected.length!==picks.length&&<button onClick={()=>keep(selected.map(p=>p.id))}>{L('불러올 수 없는 기록 정리','Remove missing items','見つからない記録を削除')}</button>}
 {notSaved&&<p>{storageWarning()}</p>}
 <div className="files17">{list.slice(0,cap).map(p=><button key={p.id} disabled={picks.length>=12&&!picks.includes(p.id)} aria-pressed={picks.includes(p.id)} onClick={()=>keep(picks.includes(p.id)?picks.filter(k=>k!==p.id):[...picks,p.id])}>
 <LazyImage src={p.image} backup={p.high} alt={recordText(p.title)}/>{picks.includes(p.id)?'✓ '+(1+picks.indexOf(p.id))+'　':''}{p.date||id}</button>)}</div>
 {list.length===0&&<p>{L('선택한 사진이 없어요','No photos selected','写真が選択されていません')}</p>}
 {list.length>cap&&<button onClick={()=>more(cap+12)}>{L('더 보기','More','もっと見る')}</button>}
 <div className="hsRow"><a href={editionUrl(id)}>{L('주간 화보','Weekly issue','週刊写真集')} ↗</a><a href={albumUrl(id)}>{L('화보 제작','Edit issues','写真集編集')} ↗</a>
 <button onClick={()=>open('poster17')}>{L('포스터 편집','Edit poster','ポスター編集')}</button>
 <button onClick={()=>open('wall')}>{L('포토월','Photo wall','フォトウォール')}</button></div>{err&&<p>{storageWarning()}</p>}</>
}
function Store({open}:{open:Open}){
 const {owned,tickets}=useWav(),home=useHaus()
 const [sleeves]=useLocal<string[]>('sleeves17',[])
 const items=useFeed('archive').value.objekts.filter(o=>owned[o.id])
 const [cap,more]=useState(12)
 const albums=sleeves.flatMap(id=>records.filter(r=>r.id===id))
 return <><div className="hsRow"><button onClick={()=>open('frames')}>{L('액자 배치','Arrange frames','フレーム配置')}</button>
 <button onClick={()=>open('tickets')}>{L('티켓 벽','Ticket wall','チケット')}</button><button onClick={()=>open('vinyl')}>{L('음악 감상실','Listening room','音楽室')}</button></div>
 <h3>Objekt　/　{items.length}</h3>
 <div className="files17">{items.slice(0,cap).map(c=><a href={'#/objekt/catalog?edition='+encodeURIComponent(c.id)} key={c.id}><LazyImage src={c.image} alt={c.title}/>{c.title}</a>)}</div>
 {items.length>cap&&<button onClick={()=>more(cap+12)}>{L('더 보기','More','もっと見る')}</button>}
 {!items.length&&<a href="#/objekt/catalog">{L('도감에서 소장 등록','Add from catalog','図鑑で所持登録')} ↗</a>}
 <h3>{L('앨범','Albums','アルバム')}　/　{albums.length}</h3>
 <div className="files17">{albums.map(r=><button onClick={()=>open('album-'+r.id)} key={r.id}><img src={recordCover(r.id)} alt=""/>{r.title}</button>)}</div>
 {!albums.length&&<button onClick={()=>open('vinyl')}>{L('앨범 고르기','Choose albums','アルバムを選ぶ')}</button>}
 <h3>{L('티켓','Tickets','チケット')}　/　{home.tickets.length+tickets.length}</h3>
 {home.tickets.map((v,i)=><p key={i}>{v.date}　{v.title}　{v.place}</p>)}{tickets.map(t=><p key={t.id}>{t.date}　{t.nickname}　/　{t.room}</p>)}
 </>
}
function Private({play}:{play:(t:Tune)=>void}){
 const home=useHaus(),wav=useWav(),videos=useFeed('videos')
 const [cues]=useLocal<Cue17[]>('moments17',[])
 const rows=[...new Set([...home.playlist,...Object.keys(wav.saved).reverse()])].flatMap(k=>{
  const v=videos.value.items.find(v=>v.id===k&&!v.unavailable);return v?[v]:[]
 })
 const [selected,select]=useState(''),[cap,more]=useState(20)
 const active=rows.find(v=>v.id===selected)
 const bind=useMoment(selected,!!active,0)
 return <>
 {active&&<><iframe className="screen17" {...bind} title={active.title} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" src={'https://www.youtube-nocookie.com/embed/'+active.id+'?autoplay=1&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin)}/>
 <div className="hsRow"><button onClick={()=>select('')}>{L('재생 종료','End','終了')}</button><button onClick={()=>play({ch:1,video:active.id})}>HAUS TV ↗</button></div></>}
 <div className="hsRow"><a href="#/media/saved">{L('보관함','Saved','保存済み')} ↗</a><a href="#/home/replay">STAGE REPLAY ↗</a></div>
 {cues.slice(0,6).map(c=><a key={c.key} href={link17(c)}>◷　{c.title}</a>)}
 <p>{L('HAUS 재생 목록과 보관함에 저장한 영상','From your HAUS playlist and saved videos','HAUS リストと保存済み動画')}　{rows.length}</p>
 {!rows.length&&<a href="#/media/all">{L('영상 보관하기','Find a video','動画を探す')} ↗</a>}
 <div className="queue17">{rows.slice(0,cap).map(v=><button key={v.id} aria-pressed={selected===v.id} onClick={e=>{select(v.id);e.currentTarget.closest('.hsSheet')?.scrollTo(0,0)}}>▶　{recordText(v.title)}</button>)}</div>
 {rows.length>cap&&<button onClick={()=>more(cap+20)}>{L('더 보기','Show more','もっと見る')}</button>}</>
}
export default function AnnexPanel({room,open,play,vinyl,selectVinyl}:{vinyl:string;selectVinyl:(v:string)=>void;room:Annex;open:Open;play:(t:Tune)=>void}){
 return room==='vinyl'?<><Deck open={open} selected={vinyl} choose={selectVinyl}/><Music open={open}/></>:room==='atelier'?<Prints open={open}/>:room==='storage'?<Store open={open}/>:<Private play={play}/>
}
