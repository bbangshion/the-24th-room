import {useEffect,useMemo,useState} from 'react'
import {Heart} from 'lucide-react'
import {href,useRoute} from '../../app/routes'
import {LazyImage,Modal} from '../../components/ui'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {members,memberIndex} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import type {MemberId} from '../../data/model'
import {memberName,nameFor,recordText} from '../../i18n/records'
import {useLocale} from '../../i18n/locale'
import {L,normalize,storageWarning} from '../os/common'
import {usePicks212} from '../brief/picks212'
import {useRoll} from '../records/roll'
import {useVolume} from '../issues/personalLog'
import {archiveCuts,combineCuts,concept,decodeBook,displayTime,emptyBook,flip,key214,keyFor,matching,parseTime,sameCombo,validVideo,vocabulary,type Book,type Cut,type Edit,type Filter,type Scene} from './book214'
import './book214.css'

const tagName=(t:string)=>Object.hasOwn(vocabulary,t)?L(...vocabulary[t as keyof typeof vocabulary]):t
const tagList=(tags:string[])=>tags.map(tagName).join('　')
const media=(s:Scene)=>href('media','all',{video:s.video,at:String(s.at)})
const lookup=()=>{try{return localStorage.getItem(key214)}catch{return null}}
const clearFilter=():Filter=>({member:'',tags:[]})
const scopeName=(v:string)=>v==='four'?'MY FOUR':v?nameFor(v as MemberId):L('전체 멤버','All members','全メンバー')
const none:Record<string,string>={}
const searchLabel=()=>L('스타일 찾기','Find a look','スタイル検索')
const savedLabel=()=>L('저장한 조합','Saved sets','保存した組み合わせ')
const editLabel=()=>L('태그와 메모','Tags and notes','タグとメモ')
const removeLabel=()=>L('삭제','Delete','削除')

function Shot({cut}:{cut:Cut}){
 return <span className="lbPhoto" style={{'--point':cut.position} as React.CSSProperties}>
  {cut.movie?<VideoThumbnail id={cut.movie}/>:<LazyImage as="span" src={cut.image} backup={cut.backup} alt={nameFor(cut.member)+' '+recordText(cut.caption)}/>}
 </span>
}
function Tags({all,selected,toggle,fixed}:{all:string[];selected:string[];toggle:(v:string)=>void;fixed?:string}){
 return <div className="lbTags">{all.map(t=><button key={t} type="button" data-look={t} aria-pressed={selected.includes(t)}
  disabled={fixed===t||!selected.includes(t)&&selected.length>=24} onClick={()=>toggle(t)}>{tagName(t)}</button>)}</div>
}
function Editor({cut,entry,close,apply,all,incoming,fixed}:{cut:Cut;entry?:Edit;close:()=>void;apply:(next?:Edit)=>void;all:string[];incoming?:Scene;fixed?:string}){
 const [tags,tagsTo]=useState(cut.tags),[note,noteTo]=useState(entry?.note??'')
 const [q,search]=useState(''),[custom,tagTo]=useState(''),[confirm,ask]=useState(false)
 const [video,pick]=useState(entry?.scene?.video??''),[time,seek]=useState(displayTime(entry?.scene?.at??0))
 const feed=useFeed('videos')
 const matches=useMemo(()=>{
  const term=normalize(q)
  return feed.value.items.filter(v=>!v.unavailable&&(term?normalize(v.id+' '+v.title+' '+v.date).includes(term):v.members.includes(cut.member)&&v.broadcast)).slice(0,12)
 },[q,cut.member,feed.value])
 const find=(id?:string)=>id&&feed.value.items.find(v=>v.id===id&&!v.unavailable)
 const selected=find(video),offer=find(incoming?.video)
 const at=parseTime(time)
 const own=custom.trim().replace(/^#+/,'').trim()
 const customTag=all.find(t=>tagName(t).replace(/^#/,'').toLowerCase()===own.toLowerCase())||'#'+own
 const extra=own&&!tags.includes(customTag)?[customTag]:[]
 const blocked=!!video&&(!selected&&entry?.scene?.video!==video||at===null)||tags.length+extra.length>24
 const submit=()=>{if(!blocked)apply({tags:[...tags,...extra].filter(t=>t!==fixed),note:note.trim(),...(video&&at!==null?{scene:{video,at}}:{})})}
 return <Modal className="lbEditor" label={nameFor(cut.member)+'　'+editLabel()} onClose={close}>
  <div className="lbEdit">
   <div className="lbView"><Shot cut={cut}/><span>{recordText(cut.caption)}</span></div>
   <div className="lbFields">
    <Tags all={[...new Set([...tags,...all])]} selected={tags} toggle={x=>tagsTo(flip(tags,x))} fixed={fixed}/>
    {fixed&&<p>{L('기존 스타일 분류는 원래 화면에서 수정해요','Edit the original tag in the style archive','元のタグはスタイル記録で変更できます')}</p>}
    <div className="lbInline"><input aria-label={L('직접 쓴 태그','Custom tag','自分のタグ')} value={custom} maxLength={28} placeholder={L('내 태그 만들기','New tag','タグを作成')} onChange={e=>tagTo(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(extra.length&&tags.length<24){tagsTo([...tags,...extra]);tagTo('')}}}}/>
     <button type="button" disabled={!extra.length||tags.length>=24} onClick={()=>{tagsTo([...tags,...extra]);tagTo('')}}>{L('추가','Add','追加')}</button></div>
    <label>{L('남겨 두고 싶은 말','Why I love this look','この日の思い出')}<textarea maxLength={320} rows={2} value={note} onChange={e=>noteTo(e.target.value)}/></label>
    <details open={!!incoming||!!video}><summary>{L('무대와 재생 시각 연결','Link a video and time','映像と再生位置を登録')}</summary>
     {incoming&&offer&&<button className="lbOffer" onClick={()=>{pick(incoming.video);seek(displayTime(incoming.at))}}>{L('가져온 장면 선택','Use selected scene','選んだシーンを使う')}　{displayTime(incoming.at)}　{recordText(offer.title)}</button>}
     <input type="search" value={q} placeholder={L('영상 제목 또는 영상 번호','Video title or ID','映像タイトルまたは動画ID')} aria-label={L('영상 검색','Find a video','動画検索')} onChange={e=>search(e.target.value)}/>
     <select aria-label={L('영상 선택','Select video','映像選択')} value={video} onChange={e=>{pick(e.target.value);seek('00:00')}}>
      <option value="">{L('연결 안 함','No video','未設定')}</option>
      {video&&!matches.some(x=>x.id===video)&&<option value={video}>{selected?recordText(selected.title):video}</option>}
      {matches.map(v=><option key={v.id} value={v.id}>{v.date}　{recordText(v.title)}</option>)}
     </select>
     {!!q&&!matches.length&&<p>{L('일치하는 영상이 없어요','No matching video','該当する映像はありません')}</p>}
     {!!video&&<><label>{L('시작 시각  분과 초','Start time  mm:ss','再生位置  分と秒')}<input aria-invalid={at===null} value={time} maxLength={8} onChange={e=>seek(e.target.value)}/></label>
      {at===null?<p role="alert">{L('예시 01:12','Example 01:12','入力例 01:12')}</p>:selected&&<a href={media({video,at})} target="_blank" rel="noreferrer">{L('새 탭에서 이 장면 확인','Check in a new tab','新しいタブで確認')}　{displayTime(at)}</a>}</>}
    </details>
    <p>{L('태그와 메모는 이 브라우저에만 남아요','Tags and notes stay in this browser','タグとメモはこのブラウザに保存されます')}</p>
    <div className="lbInline">
     <button className="lbBtn" disabled={blocked} onClick={submit}>{L('룩북에 저장','Save to lookbook','保存する')}</button>
     {entry&&<button onClick={()=>confirm?apply():ask(true)}>{confirm?L('이 기록을 지울까요?','Delete this entry?','この記録を削除しますか？'):removeLabel()}</button>}
     {confirm&&<button onClick={()=>ask(false)}>{L('취소','Cancel','キャンセル')}</button>}
    </div>
   </div>
  </div>
 </Modal>
}

function ArchiveInput({set,legacy,book}:{set:(m:Map<string,Cut>)=>void;legacy:Record<string,string>;book:Book}){
 const album=useRoll()
 const {value}=useFeed('archive')
 const clips=useFeed('videos')
 useEffect(()=>set(archiveCuts([...album.local,...value.photos],value.objekts,clips.value.items,album.ids,legacy,book)),[album.ids,album.local,value,clips.value,legacy,book,set])
 return null
}

function Lookbook(){
 useLocale()
 const {query}=useRoute()
 const {ids}=usePicks212()
 const {looks=none}=useVolume()
 const album=useRoll()
 const [extra,deliver]=useState<Map<string,Cut>>(()=>new Map())
 const [raw,update]=useState(lookup)
 const [failed,warn]=useState(false)
 const decoded=useMemo(()=>decodeBook(raw),[raw])
 const book=useMemo(()=>decoded??emptyBook(),[decoded])
 useEffect(()=>{
  const refresh=(e:StorageEvent)=>{if(!failed&&(!e.key||e.key===key214))update(lookup())}
  window.addEventListener('storage',refresh)
  return ()=>window.removeEventListener('storage',refresh)
 },[failed])
 const save=(next:Book)=>{
  const value=JSON.stringify(next)
  if(!decoded||!decodeBook(value)){warn(true);return false}
  try{localStorage.setItem(key214,value);warn(false)}catch{warn(true)}
  update(value);return true
 }
 const needArchive=!!(Object.keys(looks).length||album.ids.length||Object.keys(book.edits).some(k=>!concept.some(c=>c.key===k)))
 const collections=useMemo(()=>combineCuts(looks,book,needArchive?extra:new Map()),[book,looks,extra,needArchive])
 const all=useMemo(()=>[...new Set([...Object.keys(vocabulary),...Object.values(book.edits).flatMap(x=>x.tags),...book.combos.flatMap(x=>x.tags)])],[book])
 const cuts=new Map(collections.map(c=>[c.key,c]))
 const member=query.get('member') as MemberId
 const highlight=memberIndex.has(member)?member:ids.includes('S20')?'S20':ids[0]
 const hero=cuts.get(keyFor(highlight,highlight==='S20'?3:2))!
 const model=memberIndex.get(highlight)!
 const cover=book.edits[hero.key]
 const id=query.get('video'),at=parseTime(query.get('at')??'0')
 const incoming=validVideo(id)&&at!==null?{video:id,at}:undefined
 const [mode,view]=useState<'home'|'browse'|'saved'>('home'),[filter,change]=useState<Filter>(clearFilter)
 const [limit,more]=useState(12),[edit,open]=useState<string>()
 const active=edit&&cuts.get(edit)
 const saved=book.combos.some(c=>sameCombo(c,filter))
 const search=(next:Filter)=>{change(next);more(12);view('browse')}
 const openScope=(key:string)=>{search({member:key,tags:[]})}
 const result=collections.filter(c=>matching(c,filter,ids))
 const linked=Object.keys(book.edits).reverse().flatMap(key=>cuts.get(key)??[])
 const headline=mode==='home'?L('나의 룩북','My lookbook','マイルックブック'):mode==='saved'?savedLabel():searchLabel()
 const toggleCombo=(entry:Filter)=>save({...book,combos:book.combos.some(c=>sameCombo(c,entry))?book.combos.filter(c=>!sameCombo(c,entry)):[entry,...book.combos]})
 const setEntry=(key:string,e?:Edit)=>{
  const edits={...book.edits}
  if(e)edits[key]=e
  else delete edits[key]
  if(save({...book,edits}))open(undefined)
 }
 const gallery=(list:Cut[])=> <div className="lbGallery">{list.map(c=>{
  const m=memberIndex.get(c.member)!,entry=book.edits[c.key]
  return <article key={c.key} data-cut={c.key}>
   <button type="button" onClick={()=>open(c.key)}>
    <Shot cut={c}/>
    <span className="lbNames"><span>{m.en}</span><b>{memberName(m)}</b><small>{c.member}</small></span>
    <span className="lbCaption">{tagList(c.tags.filter(x=>x!=='white').slice(0,3))||recordText(c.caption)}</span>
   </button>
   {entry?.note&&<p>{entry.note}</p>}
   {entry?.scene&&<a href={media(entry.scene)}>{L('저장한 장면','Saved scene','保存したシーン')}　{displayTime(entry.scene.at)}</a>}
  </article>
 })}</div>
 return <div className="wrap page lb214">
  {needArchive&&<ArchiveInput set={deliver} legacy={looks} book={book}/>}
  <div className="lbMast"><h1>My <em>Lookbook</em></h1>
   <nav aria-label={headline}>
    <button aria-pressed={mode==='home'} onClick={()=>view('home')}>{L('나의 룩북','My lookbook','マイルックブック')}</button>
    <button aria-pressed={mode==='browse'} onClick={()=>view('browse')}>{searchLabel()}</button>
    <button aria-pressed={mode==='saved'} onClick={()=>{view('saved');more(12)}}>{savedLabel()}</button>
   </nav>
  </div>
  {!decoded?<p role="alert">{L('기존 기록을 읽지 못해 저장을 잠시 멈췄어요','Unreadable records are protected from replacement','保存された記録を保護するため書き込みを停止しました')}</p>:failed&&<p role="alert">{storageWarning()}</p>}
  {incoming&&<p className="lbIncoming">{L('기억할 장면이 있어요  사진을 고른 뒤 가져온 장면을 선택하세요','Pick a photo to attach your selected scene','写真を選び、選択したシーンを登録してください')}　{displayTime(incoming.at)}</p>}
  {mode==='home'?<>
   <section className="lbLead">
    <button onClick={()=>open(hero.key)}><Shot cut={hero}/></button>
    <div className="lbCopy">
     <div className="lbFine">{ids.includes(highlight)?'MY FOUR':'ANDLESS'} <i/> {hero.caption.toUpperCase()}</div>
     <div className="lbCap"><h2>{model.en.slice(0,3)}<em>{model.en.slice(3)}</em></h2><b>{model.id}　{memberName(model)}</b></div>
     <p>{cover?.note||(highlight==='S20'?L('양 갈래로 땋은 금발이 유난히 예뻐서\n이날 시온이는 꼭 남겨 두고 싶었어요','Those blonde braids made this one\na photo of ShiOn I wanted to keep','金髪の三つ編みがとても可愛くて\nこの日のシオンを残したくなりました'):L('다시 꺼내 보고 싶은 모습에\n좋아하는 이유를 남겨 보세요','Save a favorite photo and\nwrite down why you love it','お気に入りの一枚に好きな理由を残しましょう'))}</p>
     <div className="lbTags">{hero.tags.map(t=><button key={t} onClick={()=>search({member:'',tags:[t]})}>{tagName(t)}</button>)}</div>
     <div className="lbActions"><button className="lbBtn" onClick={()=>search({member:'',tags:hero.tags})}>{L('이 조합으로 찾기','Find this look','この条件で検索')}</button>
      <button onClick={()=>open(hero.key)}><Heart size={17} fill={cover?'currentColor':'none'}/>{cover?editLabel():L('룩북에 저장','Save look','保存する')}</button>
     </div>
     {cover?.scene&&<a href={media(cover.scene)}>{L('저장한 장면','Saved scene','保存したシーン')}　{displayTime(cover.scene.at)}</a>}
    </div>
   </section>
   <div className="lbHead"><div><div className="lbFine">ANDLESS <i/> MY FOUR</div><h2>{L('화이트 룩으로 모은 네 사람','Four in white','白を着た4人')}</h2></div>
    <div className="lbLinks"><button onClick={()=>search({member:'four',tags:['white']})}>{L('화이트 룩','White looks','白い衣装')}</button>
    <button onClick={()=>openScope('four')}>{L('네 명 전체 컷','All four members','4人の全カット')}</button></div>
   </div>
   {gallery(ids.map(x=>cuts.get(keyFor(x,2))!))}
  </>:mode==='browse'?<>
   <div className="lbLine">
    <select aria-label={L('멤버','Member','メンバー')} value={filter.member} onChange={e=>search({...filter,member:e.target.value})}>
     {['','four',...members.map(m=>m.id)].map(id=><option key={id} value={id}>{memberIndex.has(id as MemberId)?id+' ':''}{scopeName(id)}</option>)}
    </select>
    <button onClick={()=>search(clearFilter())}>{L('전체 보기','Reset','すべて表示')}</button>
    <button disabled={!filter.tags.length} onClick={()=>toggleCombo(filter)}>{saved?L('조합 저장 취소','Unsave set','保存を解除'):L('조합 저장','Save set','組み合わせを保存')}</button>
   </div>
   <Tags all={all} selected={filter.tags} toggle={v=>search({...filter,tags:flip(filter.tags,v)})}/>
   <p className="lbCount" role="status">{L('선택한 태그가 모두 있는 컷','Looks with all selected tags','すべての条件に合うカット')}　{result.length}</p>
   {result.length?gallery(result.slice(0,limit)):<p>{L('태그를 하나씩 풀어 보세요','Try removing one tag at a time','タグを一つずつ外してみてください')}</p>}
   {result.length>limit&&<button className="lbMore" onClick={()=>more(n=>n+12)}>{L('더 보기','More','もっと見る')}</button>}
  </>:<>
   {book.combos.map((entry,i)=><div className="lbLine" key={i}><button onClick={()=>search(entry)}>{scopeName(entry.member)}　{tagList(entry.tags)}</button><button onClick={()=>toggleCombo(entry)}>{removeLabel()}</button></div>)}
   {!book.combos.length&&<button className="lbMore" onClick={()=>view('browse')}>{L('첫 조합을 골라 보세요','Choose a first set','最初の組み合わせを選ぶ')}</button>}
   <div className="lbHead"><h2>{L('저장한 컷','Saved looks','保存したカット')}　{linked.length}</h2></div>
   {gallery(linked.slice(0,limit))}
   {linked.length>limit&&<button className="lbMore" onClick={()=>more(n=>n+12)}>{L('더 보기','More','もっと見る')}</button>}
  </>}
  <nav className="lbFoot"><a href={href('my','four')}>MY FOUR</a><a href={href('media','same')}>STAGE REPLAY</a><a href={href('archive','photos',{saved:'1'})}>{L('내 사진첩','My album','マイアルバム')}</a></nav>
  {active&&<Editor cut={active} close={()=>open(undefined)} apply={e=>setEntry(active.key,e)} entry={book.edits[active.key]} all={all} fixed={looks[active.key]} incoming={incoming}/>}
 </div>
}

export default function Lookbook214(){
 const route=useRoute()
 return <Lookbook key={route.query.toString()}/>
}
