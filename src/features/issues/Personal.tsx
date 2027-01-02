import {Source183} from '../../components/Sources183'
import {Report18} from './Report18'
import { useEffect, useRef, useState } from 'react'
import { useToday } from '../../app/dates'
import { useWav } from '../../app/wavState'
import { useFeed, media } from '../../data/DataSyncService'
import { memberIndex,members } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { memberName, recordText } from '../../i18n/records'
import { L } from '../os/common'
import { useHaus } from '../haus/store'
import { clock,slips } from '../haus/moments'
import { combine,saveLine,useVolume,knownPeriod,type Counts } from './personalLog'
import { fileFor,pad,issueWeek,issueMember } from './model'
import { colorOf } from './Favorite'
import { shots } from './looks'
import { portraitsFor } from '../exhibition/portraitBook'
import './personal.css'
import {makeEdition,usePlates} from './folio164'
import {useCabinet,annotate} from './cabinet164'
import {Reader164,Editor164,Notice} from './Reader164'

export type LeafData={head:string; title:string; caption:string; art?:string; original?:string; fallback?:string;uid?:string;source?:string;date?:string;thumb?:string;masterWidth?:number;masterHeight?:number}
function plate(id?:string){
  return id&&shots.some(s=>s.id===id&&s.high?.startsWith('https://raw.githubusercontent.com/bbangshion/'))?'media/wav-editions/'+id+'.webp':undefined
}
export const rank=(values:Counts)=>Object.entries(values).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
const roomNames:Record<string,[string,string,string]>={
  mine:['내 방','My room','マイルーム'],hall:['복도','Hallway','廊下'],lobby:['로비','Lobby','ロビー'],
  lounge:['거실','Lounge','リビング'],gallery:['전시실','Gallery','展示室'],arena:['공연장','Arena','アリーナ'],
  cinema:['영화관','Cinema','映画館'],entry:['현관','Entrance','玄関'],kitchen:['주방','Kitchen','キッチン'],
  balcony:['베란다','Balcony','バルコニー']
}
export function periods(now:string,months:string[],keys:string[]){
  const options=new Set([now.slice(0,7),now.slice(0,4)])
  for(const item of [...months,...keys]){
    const p=item.slice(0,7)
    if(knownPeriod(p)&&p<=now.slice(0,7)){options.add(p);options.add(p.slice(0,4))}
  }
  return [...options].sort().reverse()
}
export function OnShelf(){
  const log=useVolume(),wav=useWav(),home=useHaus(),today=useToday()
  const available=periods(today,[...Object.keys(log.months),...Object.keys(log.notes)],
    [...Object.values(wav.owned),...Object.values(wav.watched),...slips(home).map(m=>m.date)])
  return <div className="pvShelf">
    <small>PERSONAL EDITIONS</small>
    <div>{available.map(p=><a key={p} href={'#/my?volume='+p}>
      {p.length===4?L(p+' 연말 결산',p+' in review',p+'年の記録'):p.replace('-',' / ')}
    </a>)}</div>
  </div>
}
function Photograph({leaf,report}:{leaf:LeafData;report:(text:string)=>void}){
  const [bad,fail]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const [open,show]=useState(false)
  const [originalFailed,reset]=useState(false)
  const small=leaf.masterWidth&&leaf.masterHeight&&leaf.art&&/^media\/press164\/[a-f0-9]{24}\.webp$/.test(leaf.art)?
    leaf.art.replace('.webp','-m.webp'):undefined
  const url=[...new Set([small,leaf.art,leaf.original,leaf.fallback].map(media).filter(Boolean))][bad]
  if(!url)return <div className="pvMark">WAV</div>
  return <>
    <button className="pvOpen" aria-label={L('사진 크게 보기','Enlarge photo','写真を拡大')} onClick={()=>{show(true);dialog.current?.showModal()}}>
      <img src={url} onError={()=>fail(x=>x+1)} alt="" decoding="async" referrerPolicy="no-referrer" onLoad={e=>{
        const w=small&&!bad?leaf.masterWidth!:e.currentTarget.naturalWidth
        const h=small&&!bad?leaf.masterHeight!:e.currentTarget.naturalHeight
        const limited=leaf.head.startsWith('01')?w<2112||h<2085:w<2112&&h<1758
        report(w+' × '+h+(limited?L('   원본 크기 제한','   Limited resolution','   元画像のサイズ制限'):''))
      }}/>
    </button>
    <dialog ref={dialog} className="pvZoom" onClose={()=>show(false)} aria-label={leaf.title} onClick={()=>dialog.current?.close()}>
      {open&&<img src={small&&!bad&&!originalFailed?media(leaf.art):url} onError={()=>reset(true)} alt={leaf.title} referrerPolicy="no-referrer" />}
      <button type="button" onClick={()=>dialog.current?.close()}>{L('닫기','Close','閉じる')}</button>
    </dialog>
  </>
}
type Sofa={id:MemberId;close:()=>void;shelf:()=>void}
export default function Personal({initial,sofa}:{initial:string;sofa?:Sofa}){
  const plates=usePlates(),cabinet=useCabinet()
  const [explicit,userSelected]=useState(false)
  const [view,setView]=useState<'reader'|'editor'|''>('')
  const log=useVolume(),wav=useWav(),home=useHaus(),today=useToday()
  const section=useRef<HTMLElement>(null)
  const {photos,objekts}=useFeed('archive').value,videos=useFeed('videos').value.items
  const latest=useFeed('latest').value
  const [photoId,choose]=useState<MemberId|undefined>(sofa?.id)
  const [choice,select]=useState(initial),[index,turn]=useState(0),[progress,mark]=useState(''),[busy,working]=useState(false)
  const [unsaved,warn]=useState<string>()
  const [quality,measure]=useState({key:'',text:''})
  const start=useRef<number|null>(null)
  useEffect(()=>{if(!sofa&&knownPeriod(initial)){select(initial);turn(0);requestAnimationFrame(()=>section.current?.scrollIntoView({block:'start'}))}},[initial])
  const moments=slips(home)
  const options=periods(today,[...Object.keys(log.months),...Object.keys(log.notes)],
    [...Object.values(wav.owned),...Object.values(wav.watched),...moments.map(m=>m.date)])
  for(const month of [...Object.keys(plates?.months||{}),...Object.keys(cabinet).map(key=>key.slice(0,7))]){
    if(knownPeriod(month)&&month<=today.slice(0,7)&&!options.includes(month))options.push(month)
  }
  options.sort().reverse()
  const period=sofa?initial:options.includes(choice)?choice:today.slice(0,7)
  const annual=period.length===4,counts=combine(log,period),line=unsaved??counts.note
  const title=annual?'MY '+period+' WITH tripleS':period.replace('-',' / ')
  const [top]=rank(counts.people)
  const choiceId=top?.[0]??wav.favorites[0]
  const id=(photoId??choiceId??issueMember(issueWeek(annual?period+'-01-01':period+'-01'))) as MemberId,person=memberIndex.get(id)
  const accent=id&&person?colorOf(id):'#ddb989'
  const portrait=person&&shots.find(p=>p.members[0]===person.id)
  const cover=person?plate(portrait?.id)||portrait?.high||portrait?.original||fileFor(person.id):undefined
  const tag=person?memberName(person):'tripleS'
  const [pick]=rank(counts.photos),[movie]=rank(counts.videos),[room]=rank(counts.rooms)
  const book=person?portraitsFor(person,latest):[]
  const photo=pick&&([...shots,...book].find(p=>p.id===pick[0])||photos.find(p=>p.id===pick[0])||
    (pick[0].startsWith('exhibit-')?members.flatMap(m=>portraitsFor(m,latest)).find(p=>p.id===pick[0]):undefined))
  const owned=Object.entries(wav.owned).filter(([,d])=>d.startsWith(period)).sort((a,b)=>b[1].localeCompare(a[1]))
  const featured=owned.length?objekts.find(o=>o.id===owned[0][0]):undefined
  const watched=Object.entries(wav.watched).filter(([,d])=>d.startsWith(period)).sort((a,b)=>b[1].localeCompare(a[1]))
  const videoId=movie?.[0]||watched[0]?.[0]
  const clip=videoId&&videos.find(v=>v.id===videoId)
  const show=moments.filter(m=>m.date.startsWith(period)).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.date.localeCompare(a.date))[0]
  const roomTitle=room&&Object.hasOwn(roomNames,room[0])?L(...roomNames[room[0]]):undefined
  const none=L('아직 기록이 없어요','Nothing recorded yet','まだ記録がありません')
  const number=period.replace('-','')
  const back=person?fileFor(person.id):undefined
  const personal:LeafData[]=[
    {head:'01     /     COVER',title:tag,caption:top?L('단독 사진과 영상에서 가장 자주 만난 멤버','Most opened solo features','一番よく見たソロの記録'):
      choiceId?L('MY WAV에서 고른 최애','Your MY WAV pick','MY WAV で選んだ推し'):L('첫 기록이 쌓이기 전엔 이달의 표지를 만나보세요','A cover for this month until your first entry','最初の記録が残るまでは今月の表紙をお届けします'),art:cover,original:portrait?.high,fallback:portrait?.image||back},
    {head:'02     /     PHOTOGRAPH',title:photo?recordText(photo.title):pick?L('사진 기록','Photo log','写真の記録'):none,
      caption:pick?L('가장 자주 연 사진  '+pick[1]+'회','Most opened photo  '+pick[1], '一番開いた写真  '+pick[1]+'回'):
        L('사진을 크게 열면 여기에 담겨요','Open a photo to include it','写真を開くとここに残ります'),art:plate(photo?.id)||photo?.high||photo?.original||photo?.image,original:plate(photo?.id)?photo?.high:photo?.original,fallback:photo?.image},
    {head:'03     /     ON FILM',title:clip?recordText(clip.title):videoId?'YouTube':none,
      caption:movie?L('재생 버튼을 누른 횟수  '+movie[1]+'회',movie[1]+' play requests','再生リクエスト  '+movie[1]+'回'):videoId?
        L('시청 완료로 표시한 영상','Marked as watched','視聴済みにした映像'):L('기록한 영상이 이곳에 남아요','A saved viewing appears here','視聴記録がここに残ります'),
      art:videoId?'https://i.ytimg.com/vi/'+videoId+'/maxresdefault.jpg':undefined,fallback:videoId?'https://i.ytimg.com/vi/'+videoId+'/hqdefault.jpg':undefined},
    {head:'04     /     OBJEKT',title:owned.length?owned.length+' Objekt':none,
      caption:featured?featured.title:L('소장 등록일 기준','By binder date','登録日基準'),art:featured?.high||featured?.original||featured?.image,fallback:featured?.image},
    {head:'05     /     LIVE',title:show?show.title:none,caption:show?show.seat+'    /    '+clock(show.seconds):L('공연장에서 마음에 든 순간을 남겨 봐요','Save a moment in the arena','アリーナで好きな瞬間を保存しましょう'),
      art:show?'https://i.ytimg.com/vi/'+show.video+'/maxresdefault.jpg':undefined,fallback:show?'https://i.ytimg.com/vi/'+show.video+'/hqdefault.jpg':undefined},
    {head:'06     /     HAUS',title:roomTitle||none,caption:room?L('가장 자주 간 곳  '+room[1]+'회',room[1]+' visits','一番通った場所  '+room[1]+'回'):'THE 24TH HAUS',art:'media/haus/mark.webp'},
    {head:'07     /     NOTES',title:line||L('기억하고 싶은 한 줄','A note to keep','残しておきたい言葉'),caption:period,art:undefined},
    {head:'08     /     COLOPHON',title:'Nº  '+number,caption:'FROM A WAV     /     THE 24TH PLATFORM',art:back},
  ]
  const editor=L('아카이브 셀렉션','Archive selection','アーカイブセレクト')
  const group='media/hero-1536.webp'
  const stage=[...latest.photos,...photos.slice(0,40)].find(r=>r.id==='sony-photo-6c78035b143fc6e0c13c00'&&r.high&&!r.unavailable)
  const concepts=book.filter(r=>r.edition==='concept')
  const extras=shots.filter(x=>x.members[0]===id&&plate(x.id))
  const featuredCuts=[...extras,...concepts]
  const rotate=(annual?Number(period)-2026:Number(period.slice(0,4))*12+Number(period.slice(5))-(2026*12+12))%featuredCuts.length
  const pics=[...featuredCuts.slice(rotate),...featuredCuts.slice(0,rotate),...book.filter(r=>r.edition!=='concept'),...(stage?[stage]:[])]
  const gallery:LeafData[]=pics.map((r,n)=>{
    const caption=r.id.startsWith('exhibit-jp')?'tripleS JAPAN':r.id.startsWith('exhibit-')?
      r.credit?.replaceAll(' · ','  /  '):r.era||'tripleS'
    const title=n===0?tag:r===stage?'ANDLESS':r.id.startsWith('exhibit-')?tag:r.era||tag
    const kind=r===stage?'LIVE':caption?.includes('COSMO')?'OBJEKT':'PORTRAIT'
    return {uid:r.id,source:r.source,date:r.date,thumb:r.image,head:pad(n+1)+'     /     '+(n===0?'COVER':kind),title,
      caption:editor+'    /    '+(caption||tag)+(r.date?'    /    '+r.date:''),
      art:plate(r.id)||r.high||r.original||r.image,original:plate(r.id)?r.high:r.original,fallback:r.image}
  })
  if(gallery.length<7)gallery.push({uid:'salon',head:pad(gallery.length+1)+'     /     HAUS',title:'THE 24TH HAUS',caption:editor+'    /    HAUS',art:'media/haus/salon78.webp'})
  if(gallery.length<7&&person)gallery.push({uid:'archive',head:pad(gallery.length+1)+'     /     ARCHIVE',title:tag,
    caption:[editor,person.portrait.credit?.replaceAll(' · ',' / '),person.portrait.license].filter(Boolean).join('    /    '),
    art:person.portrait.high||person.portrait.image})
  gallery.push({uid:'hero',head:pad(gallery.length+1)+'     /     GROUP',title:'tripleS',caption:editor+'    /    LOVE&POP',art:group})
  // Data from this device always takes precedence. Fill open spreads with labelled archive selections only.
  const key=period+'.'+id
  const copy=!annual?cabinet[key]:undefined
  const edition=makeEdition(gallery,plates,id,period,tag,copy)
  const taken=new Set(personal.flatMap(page=>[page.art,page.original,page.fallback]).filter(Boolean))
  const spare=gallery.filter(item=>item.art&&!taken.has(item.art))
  for(const n of [1,2,3,4,5]){
    if([pick,videoId,owned.length,show,room][n-1])continue
    const j=spare.findIndex(item=>n===3?item.caption.includes('COSMO'):n===4?item.head.endsWith('LIVE'):
      n===5?item.head.endsWith('GROUP'):!item.caption.includes('COSMO')&&!item.head.endsWith('LIVE'))
    const alt=spare.splice(Math.max(0,j),1)[0]
    if(alt)personal[n]={...alt,head:pad(n+1)+'     /     ARCHIVE'}
  }
  if(!room&&personal[5].title===none)personal[5]={head:'06     /     ARCHIVE',title:'tripleS',caption:editor+'    /    LOVE&POP',art:group}
  if(!annual&&edition.initial.length===16){
    const used=new Set(personal.flatMap(x=>[x.art,x.original,x.fallback]).filter(Boolean))
    const supplement=edition.all.filter(page=>page.art&&!used.has(page.art)).slice(0,8)
    if(supplement.length===8){
      personal[7].head='16     /     COLOPHON'
      personal.splice(7,0,...supplement.map((item,i)=>({...item,head:pad(8+i)+'     /     PORTFOLIO'})))
    }
  }
  const pages=photoId?edition.pages:personal
  const reading=!!sofa||view==='reader',monthly=photoId&&!annual
  const page=Math.min(pages.length-1,reading&&monthly?(copy?.page??index):index)
  const close=()=>{turn(page);setView('');sofa?.close()}
  function move(n:number){
    turn(n)
    if(monthly)annotate(key,{page:n,opened:true})
  }
  const saveShelf=()=>{
    annotate(key,{bound:true,opened:true,page,order:pages.map(p=>p.uid!)})
    if(sofa)sofa.shelf()
    else {close();location.hash='#/home/haus/mine?panel=shelf'}
  }
  const p=pages[page]||pages[0],imgKey=period+page+p.art
  const change=(n:number)=>{userSelected(false);turn(Math.max(0,Math.min(pages.length-1,n)));mark('')}
  async function save(all:boolean,pdf=false){
    working(true);mark('')
    try{
      const {print}=await import('./printPersonal')
      const complete=await print(title,number,all?pages:[p],accent,photoId,pdf,pages.length,n=>mark((pdf?'PDF':all?'ZIP':'PNG')+'  '+n+' / '+(all?pages.length:1)))
      mark(complete?(pdf?L('인쇄용 PDF를 만들었어요','PDF ready','PDFを作成しました'):all?L('고화질 ZIP을 만들었어요','ZIP ready','ZIPを作成しました'):L('PNG를 만들었어요','PNG ready','PNGを作成しました')):L('불러올 수 없는 이미지는 글자로 남겼어요','Unavailable art was saved as text','一部の画像を文字で保存しました'))
    }catch{mark(L('이 기기에서는 한 장씩 저장해 주세요','Try saving one page at a time','1ページずつ保存してください'))}
    finally{working(false)}
  }
  if(sofa)return <Reader164 pages={pages} title={title} accent={accent} page={page} change={move} close={close} sofa bind={saveShelf} bound={copy?.bound}/>
  return <><section className="pv" data-testid="personal-issue" ref={section} aria-label="Personal Editions">
    <div className="pvPad" style={{backgroundColor:accent}}>
      <div className={'pvLeaf pv'+(photoId&&page===6?'Inside':page)} style={{backgroundColor:accent}}>
        <div className="pvTop"><b>WAV</b><span>{title}</span></div>
        <div className="pvFilm"><Photograph key={imgKey} leaf={p} report={text=>measure({key:imgKey,text})}/></div>
        <div className="pvType"><small>{p.head}</small><h3>{p.title}</h3><span>{p.caption}</span></div>
      </div>
    </div>
    <div className="pvBody" onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{
      if(start.current!==null&&Math.abs(start.current-e.changedTouches[0].clientX)>70&&!(e.target instanceof HTMLTextAreaElement))change(index+Math.sign(start.current-e.changedTouches[0].clientX))
      start.current=null}}>
      <div className="pvBar"><span>PERSONAL EDITIONS</span>
        <select aria-label={L('기록 기간','Period','期間')} disabled={busy||unsaved!==undefined} value={period}
          onChange={e=>{select(e.target.value);change(0)}}>
          {options.map(x=><option key={x} value={x}>{x.length===4?L(x+' 결산',x+' recap',x+'年のまとめ'):x.replace('-',' / ')}</option>)}
        </select></div>
      <h2>{annual?L('올해의 한 권','Yearbook','今年の一冊'):L('나의 월간 화보','My monthly issue','今月の一冊')}</h2>
      <div className="pvMode">
        <button disabled={busy||unsaved!==undefined} aria-pressed={!photoId} onClick={()=>{choose(undefined);change(0)}}>{L('내 기록','My journal','マイ記録')}</button>
        <button disabled={busy||unsaved!==undefined} aria-pressed={!!photoId} onClick={()=>{choose(id);change(0)}}>{L('멤버 화보','Photo issue','メンバー写真集')}</button>
        {photoId&&<select aria-label={L('화보 멤버','Featured member','メンバー選択')} value={id} disabled={busy} onChange={e=>{choose(e.target.value as MemberId);change(0)}}>
          {members.map(m=><option key={m.id} value={m.id}>{memberName(m)}</option>)}
        </select>}
      </div>
      <div className="pvTitle" aria-live="polite">{index===0&&person&&<small className="pvBadge210"><i style={{background:accent}}/>{person.id}</small>}{p.title}</div>
      <p>{p.caption}</p>
      {photoId&&p.source&&p.source.startsWith('https://')&&<Source183 group="WAV EDITIONS" url={p.source} label={p.title}/>}
      <div className="mfActions">
        <button disabled={busy} onClick={()=>{
          if(monthly)annotate(key,{page:explicit?page:copy?.page??page,opened:true})
          setView('reader')
        }}>{copy?.page&&!explicit&&!page?L('이어서 읽기','Resume','続きから'):L('책 펼치기','Read','本を開く')}</button>
        {monthly&&<button disabled={busy} onClick={()=>setView('editor')}>{L('화보 편집','Edit issue','写真集を編集')}</button>}
      </div>
      {monthly&&<Notice/>}
      {monthly&&pages.length===8&&<small>{L('새 화보를 준비하는 동안 기본 8쪽을 볼 수 있어요','The 8-page selection is available while this issue loads','基本の8ページを表示しています')}</small>}
      {!photoId&&index===6&&<label className="pvText">{L('이 기기에 저장   PNG에도 포함돼요','Saved locally and printed in the PNG','この端末に保存  PNGにも含まれます')}
        <textarea maxLength={180} value={line} onChange={e=>{const value=e.target.value;warn(saveLine(period,value)?undefined:value)}}/></label>}
      {unsaved!==undefined&&<p role="alert">{L('저장 공간이 부족해요  메모를 복사해 두세요','Storage unavailable. Copy your note.','空き容量を確認してください')}</p>}
      <nav aria-label={L('화보 페이지','Pages','ページ')}>{pages.map((x,i)=><button key={x.head} type="button" aria-label={x.head} aria-pressed={i===page} onClick={()=>{change(i);userSelected(true)}}>{pad(i+1)}</button>)}</nav>
      <div className="pvSpecs210"><small>PNG　2400 × 3000　/　300 ppi</small>
      {p.art&&quality.key===imgKey&&<small>{L('사용 사진','Source','元画像')}　{quality.text}</small>}
      </div>
      <div className="pvSave">
        <button disabled={busy} onClick={()=>save(false)}>{L('이 장 저장','Save page','このページを保存')}</button>
        <button disabled={busy} onClick={()=>save(true)}>{L(pages.length+'장 ZIP',pages.length+' PNGs ZIP',pages.length+'枚 ZIP')}</button>
        <button disabled={busy} onClick={()=>save(true,true)}>{L('인쇄용 PDF','Print PDF','印刷用 PDF')}</button>
      </div>
      {progress&&<p role="status">{progress}</p>}
      <small>{photoId?L('이달의 기록과 별개로 보관 사진을 골랐어요','Selected archive images are separate from your activity','個人記録とは別に選んだ写真です'):L('한국 시간 기준  이 브라우저에 남은 기록으로만 만들어요','Built from records on this browser in Seoul time','この端末に残る記録から作成  韓国時間基準')}</small>
    </div>
    {reading&&<Reader164 pages={pages} title={title} accent={accent} page={page} change={move} close={close} bind={monthly?saveShelf:undefined} bound={copy?.bound}/>}
    {view==='editor'&&<Editor164 initial={edition.initial} all={edition.all} pages={pages} title={copy?.title} name={tag} close={close}
      save={(name,order)=>{annotate(key,{title:name,order,page:0});turn(0);setView('');mark('')}}/>}
  </section>{!sofa&&<Report18 key={period} period={period}/>}</>
}
