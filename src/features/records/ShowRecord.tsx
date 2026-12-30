import { wording } from '../../i18n/wording.js'
import {lazy,Suspense,useMemo,useState} from 'react'
import {releases} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import {href} from '../../app/routes'
import {useWav} from '../../app/wavState'
import {useToday} from '../../app/dates'
import {VideoModal,PhotoModal,PhotoCard,VideoCard,inHistory} from '../../components/Cards'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {Faces,Cast} from '../../components/Cast'
import type {Video,Photo,Objekt} from '../../data/model'
import {recordText,nameFor} from '../../i18n/records'
import {t} from '../../i18n/locale'
import {CopyLink,L,useLocal,useJson,normalize,storageWarning} from '../os/common'
import {groupShows,musicFor,associated,photoFile} from './shows'
import type {Show} from './shows'
import {LazyImage} from '../../components/ui'
import './records.css'
const ObjektModal=lazy(()=>import('../objekt/ObjektCards').then(m=>({default:m.ObjektModal})))

function PersonalCards({id}:{id:string}){
 const {owned}=useWav()
 const [visible,toggle]=useState(false)
 const [chosen,save,failed]=useLocal<string[]>('show.cards.'+id,[])
 const selected=Array.isArray(chosen)?chosen.filter(k=>!!owned[k]):[]
 return <details className="recordFold" onToggle={e=>toggle(e.currentTarget.open)}>
  <summary>{L('이 무대와 함께 간직한 Objekt','My Objekts for this show','このステージと残すマイObjekt')} {selected.length}</summary>
  <p>{L('직접 고른 소장 카드는 이 기기에만 남고 방송 발행 카드와 따로 보여요','Personal picks on this device only No official connection to the show is implied','端末だけに保存する個人の選択です。番組の公式発行とは別です')}</p>
  {failed&&<p role="alert">{storageWarning()}</p>}
  {visible&&(Object.keys(owned).length?<CardList selected={selected} save={save}/>:<a className="recordLink" href={href('objekt','catalog')}>{L('먼저 소장 카드를 등록하세요','Add an Objekt first','所持カードを登録')}</a>)}
 </details>
}
function CardList({selected,save}:{selected:string[];save:(ids:string[])=>void}){
 const {owned}=useWav()
 const {value,status}=useFeed('archive')
 const [filter,search]=useState('')
 const [card,open]=useState<Objekt>()
 const cards=useMemo(()=>value.objekts.filter(o=>owned[o.id]),[value,owned])
 const picked=cards.filter(c=>selected.includes(c.id))
 const term=normalize(filter)
 const options=cards.filter(c=>!selected.includes(c.id)&&(!term||normalize([c.id,c.title,c.season,c.serial,...c.members.map(m=>nameFor(m))].join(' ')).includes(term))).slice(0,12)
 return <>
  {picked.map(o=><div className="recLine" key={o.id}><button onClick={()=>open(o)}>{wording(o.title)}</button><button onClick={()=>save(selected.filter(x=>x!==o.id))}>{L('연결 해제','Unlink','解除')}</button></div>)}
  {cards.length?<><input type="search" aria-label={L('소장 카드 검색','Search collection','所持検索')} placeholder={L('멤버, 시즌, 번호','Member, season, no.','メンバー、シーズン、番号')} value={filter} onChange={e=>search(e.target.value)}/>
   <div className="recordChoices">{options.map(o=><button key={o.id} onClick={()=>save([...selected,o.id])}><LazyImage as="span" src={o.image} backup={o.original} alt="" aspect="2/3"/>＋ {wording(o.title)}</button>)}</div>
   {!options.length&&<p>{L('추가할 카드가 없어요','No cards to add','追加できるカードなし')}</p>}</>:<a href={href('objekt','catalog')}>{status==='fallback'?L('도감 열기','Catalog','図鑑'):L('먼저 소장 카드를 등록하세요','Add an Objekt first','所持カードを登録')}</a>}
  {card&&<Suspense fallback={<progress/>}><ObjektModal item={card} onClose={()=>open(undefined)}/></Suspense>}
 </>

}
function ShowPhotos({event}:{event:Show}){
 const [photo,view]=useState<Photo>()
 const [count,more]=useState(4)
 const photos=useJson<Photo[]>('data/os/'+photoFile(event.id),[])
 const {images}=useMemo(()=>associated(event,[],Array.isArray(photos)?photos:[]),[event,photos])
 const expanded=count>=images.length
 return <>
 {!!images.length&&<section><h3>{L('방송 관련 사진','Show photos','番組関連写真')} {images.length}</h3><p className="recHint">{L('방송명과 날짜를 출처에서 대조했어요 사진을 누르면 원문을 볼 수 있어요','Archive images matched by date and show Open a photo for its source','日付と番組名を照合した写真です。写真から出典を確認できます')}</p>
 <div className="media-grid">{images.slice(0,count).map(p=><PhotoCard photo={p} open={()=>view(p)} key={p.id}/>)}</div>
 {images.length>4&&<button className="recButton" onClick={()=>more(expanded?4:count+12)}>{expanded?L('접기','Less','閉じる'):L('사진 더 보기','More photos','写真をもっと見る')+' '+count+'/'+images.length}</button>}</section>}
 {photo&&<PhotoModal photo={photo} photos={images} select={view} onClose={()=>view(undefined)}/>}
 </>
}
const urlFor=(id:string)=>href('media','record',{event:id})
function Page({event,all,videos}:{event:Show;all:Show[];videos:Video[]}){
 const {watched,saved}=useWav()
 const [play,show]=useState<Video>()
 const [section,pick]=useState('all')
 const [pinned,pin,error]=useLocal<string[]>('show.pinned',[])
 const {clips,date,id,songs}=event
 const {signal}=useMemo(()=>associated(event,videos,[]),[event,videos])
 const music=musicFor(event,releases)
 const main=clips[0]
 const cams=clips.filter(v=>v.broadcast.cut==='focus')
 const rows=clips.filter(v=>section==='all'||(section==='focus'?v.broadcast.cut==='focus':section==='new'?!inHistory(v,watched):inHistory(v,saved)))
 const nearby=all.filter(x=>x.id!==id&&x.songs.some(s=>songs.includes(s))).sort((a,b)=>Math.abs(Date.parse(a.date)-Date.parse(date))-Math.abs(Date.parse(b.date)-Date.parse(date))).slice(0,4)
 const keep=Array.isArray(pinned)?pinned:[]
 const liked=keep.includes(id)
 const full=new URL(urlFor(id),location.origin+location.pathname).href
 return <article className="recordPage">
 <div className="recTools"><a href={'#/home/replay?video='+main.id}>STAGE REPLAY ↗</a><a href={href('media','stage' ,{show:event.show,q:date.replaceAll('-','')})}>{L('방송 목록','Broadcasts','放送一覧')}</a>
 <a href={href('archive','schedule',{date,event:id})}>{L('캘린더','Calendar','カレンダー')}</a>
 <CopyLink url={full}/></div>
 <div className="recordLead">
 <button className="recScreen" aria-label={L('대표 영상 재생','Play featured video','代表映像を再生')} onClick={()=>show(main)}>
 <VideoThumbnail id={main.id} large unavailable={main.unavailable}/><span>▶ {main.broadcast.cut==='focus'?L('직캠','Fan cam','チッケム'):main.broadcast.cut==='group'?L('단체캠','Group cam','グループ'):L('무대','Stage','ステージ')}</span></button>
 <div><time>{date}</time>　{t(event.show)}<h2>{songs.map(title=>recordText(title)).join(' / ')}</h2>
 <Cast video={main}/>
 <div className="recNumbers">{[[L('방송 영상','Clips','映像'),clips.length],[L('개인 직캠','Focus cams','個人映像'),cams.length],[L('시청 완료','Watched','視聴済み'),clips.filter(v=>inHistory(v,watched)).length]].map(([label,count])=><div key={label}><b>{count}</b>{label}</div>)}</div>
 <button className="recButton" aria-pressed={liked} onClick={()=>pin(liked?keep.filter(k=>k!==id):[id,...keep])}>{liked?L('저장한 회차','Saved show','保存済み'):L('이 회차 저장','Save this show','この回を保存')}</button>
 {error&&<small>{storageWarning()}</small>}</div></div>
 <p className="recHint">{L('방송일과 프로그램이 같은 영상입니다 개인 직캠도 방송 영상 수에 포함돼요 저장한 회차는 이 기기의 MY WAV에서 열 수 있어요','Grouped by show and air date Clips include focus cams Saved shows are in MY WAV on this device','放送日と番組で集計。映像数には個人映像を含みます。保存した回はこの端末のMY WAVで開けます')}</p>
 <div className="recTools">{[['all',L('전체','All','すべて')],['focus',L('개인 직캠','Focus cams','個人映像')],['new',L('미시청','Unwatched','未視聴')],['saved',L('보관함','Saved','保存')]].map(([key,label])=><button key={key} aria-pressed={section===key} onClick={()=>pick(key)}>{label}</button>)}</div>
 <div className="recordClips">{rows.map(v=><button className="recClip" key={v.id} onClick={()=>show(v)}><VideoThumbnail id={v.id} unavailable={v.unavailable}/><span>{v.members.length?<Faces members={v.members}/>:<small>{L('출연진 미확인','Cast unknown','出演未確認')}</small>}<strong>{recordText(v.title)}</strong><small>{v.channel} {inHistory(v,watched)?'✓':''}</small></span></button>)}</div>
 {!rows.length&&<p>{L('이 조건의 영상이 없어요','No matching clips','映像がありません')}</p>}
 {!!music.length&&<section><h3>{L('무대에서 들은 곡','Music from the stage','ステージの曲')}</h3>
 {music.map(({r,t:track})=><div key={r.id+track.title} className="recLine"><a href={href('archive','discography',{release:r.id})}>{recordText(track.title)} {recordText(r.title)}</a>
 {track.source&&<a href={track.source} target="_blank" rel="noreferrer">{L('곡 정보','Track','楽曲')}</a>}</div>)}</section>}
 {signal&&<section><h3>SIGNAL</h3><p className="recHint">{L('같은 날 공개되고 제목에 방송명이 있는 공식 영상입니다','Official video dated that day with the show named in its title','同じ日付で番組名がタイトルにある公式映像です')}</p><div className="recordClips"><VideoCard video={signal} open={()=>show(signal)}/></div></section>}
 {photoFile(id)&&<ShowPhotos event={event}/>}
 <PersonalCards id={id}/>
 {!!nearby.length&&<section><h3>{L('같은 곡, 다른 무대','Other stages of the same song','同じ曲の別のステージ')}</h3>
 {nearby.map(x=><a key={x.id} className="recLine" href={urlFor(x.id)} onClick={()=>window.scrollTo(0,0)}><span>{t(x.show)}　{x.date}</span><span>{x.clips.length}</span></a>)}</section>}
 {play&&<VideoModal video={play} autoPlay={!play.unavailable} onClose={()=>show(undefined)}/>}
 </article>
}

export default function ShowRecord({id}:{id:string}){
 const {value,status}=useFeed('videos')
 const today=useToday()
 const all=useMemo(()=>groupShows(value.items).filter(x=>x.date<=today),[value,today])
 const event=all.find(x=>x.id===id)
 return event?<Page key={id} event={event} all={all} videos={value.items}/>:<p role="status">{status==='fallback'?L('방송 자료 확인 중','Checking shows','放送を確認中'):L('해당 회차를 찾을 수 없어요','Show unavailable','該当回がありません')} <a href={href('media','stage')}>{L('방송 목록','Broadcasts','放送一覧')}</a></p>
}
