import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { memberIndex } from '../../data/catalog'
import { Print, PrintGlass, enlarge } from './PrintGlass'
import { asset } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { memberName } from '../../i18n/records'
import { L } from '../os/common'
import { copyFor, Favorite, memberInk } from '../issues/Favorite'
import { editionUrl, issueDate, issueMember, order, pad } from '../issues/model'
import { lastPage, annotate, schedule, useBooks, weekFor, type Leaf } from './press'
import { sound } from './foley'
import './press.css'
import { YearShelf } from './MonthlyHaus'
import { OnShelf } from '../issues/Personal'

type Props = { year:()=>void;monthly:(key:string)=>void; today:string; panel:string; member?:MemberId; issue:string|null; close:()=>void }
const titleFor = (no: number) => copyFor(issueMember(no))[0]
const nameFor = (id: MemberId) => memberName(memberIndex.get(id)!)
const spreads = () => window.matchMedia('(min-width: 860px) and (min-height: 500px) and (pointer: fine)').matches
function ink(id:MemberId) {
  const accent:Record<string,string> = { S21:'#ffacc6', S19:'#debe7e', S20:'#f7aeb3', S12:'#173ebb', S18:'#cff889' }
  return {...memberInk(id), '--slip':accent[id] || 'var(--we-tint)'} as CSSProperties
}
type Zoom=(pos:number,count?:number)=>void
function Cover({no,zoom}: {no:number;zoom?:Zoom}) {
  const id = issueMember(no)
  return <div className="prCover">
    <div className="prCap"><span>WAV EDITIONS</span><span>Nº {pad(no+1)}</span></div>
    <div className="prPortrait">{zoom?<button className="prEnlarge" aria-label={enlarge(0)} onClick={()=>zoom(0)}>
      <Print id={id} pos={0}/></button>:<Print id={id} pos={0}/>}</div>
    <div className="prSignature"><i>{titleFor(no)}</i><span>{nameFor(id)} <Favorite id={id}/></span></div>
  </div>
}
function Wrap({no, receive}: {no:number; receive:()=>void}) {
  const [torn, tear] = useState(false)
  useEffect(()=>{
    if(!torn) return
    const timer = setTimeout(receive, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850)
    return ()=>clearTimeout(timer)
  },[torn,receive])
  return <div className="prMail" data-torn={torn}>
    <div className="prMailer">
      <div className="prCopy"><Cover no={no}/></div>
      <div className="prKraft">
        <div className="prTab">WAV EDITIONS</div>
        <div className="prLabel">
          <div className="prCap"><span>THE 24TH HAUS</span><span>01 / 01</span></div>
          <i>{titleFor(no)}</i>
          <div className="prTo">TO &nbsp; WAV &emsp; / &emsp; {L('내 방', 'My room', '自分の部屋')}</div>
          <span className="prCode"/>
          <div className="prCap"><span>{issueDate(no).replaceAll('-',' ')}</span><span>ISSUE {pad(no+1)}</span></div>
        </div>
        <div className="prEmboss">24</div>
      </div>
    </div>
    <button className="prMain" disabled={torn} data-testid="unseal" onClick={()=>{sound('tear'); tear(true)}}>
      {L('포장 뜯기', 'Unwrap', '包装を開ける')}
    </button>
  </div>
}
function Insert({id,zoom}: {id:MemberId;zoom:Zoom}) {
  const [turned,flip]=useState(false)
  if(id==='S12')return <div className="prInsert prColorFilm" data-id={id}>
    <div className="prFilmHead"><i>{memberIndex.get(id)!.en}</i><small>COLOR FILM</small></div>
    <div className="prStrip" data-back={turned}>
      {turned?<div className="prImprint"><Favorite id={id}/><i>{copyFor(id)[0]}</i><small>WAV EDITIONS</small></div>:
        [0,1,2].map(i=><button key={i} className="prFrame" aria-label={enlarge(i)} onClick={()=>zoom(i,3)}>
          <Print id={id} pos={i}/>
        </button>)}
    </div>
    <div className="prFilmFoot">
      <span>{turned?nameFor(id):L('사진을 눌러 확대','Tap a frame to enlarge','タップして拡大')}</span>
      <button aria-label={L('부록 뒤집기','Flip the insert','付録を裏返す')} aria-pressed={turned} onClick={()=>{
        flip(!turned);sound('rustle')
      }}>{turned?L('앞면','Front','表面'):L('뒤집기','Flip','裏面')}</button>
    </div>
  </div>
  const label = id==='S21' ? 'BOOKMARK' : id==='S19' ? 'STICKER' : id==='S20' ? 'POSTCARD' :
    id==='S18' ? 'MINI PORTRAIT' : 'PHOTO PRINT'
  return <div className="prInsert" data-id={id}>
    <small>EXTRA &nbsp; / &nbsp; {label}</small>
    <button className="prGift" aria-label={L('부록 뒤집기','Flip the insert','付録を裏返す')} aria-pressed={turned} onClick={e=>{
      e.stopPropagation(); flip(!turned);sound('rustle')
    }}>
      <span className="prRecto">
        {id==='S21'||id==='S19'? <Favorite id={id}/> : <Print id={id} pos={0}/>}
        <em>{id==='S20' ? <Favorite id={id}/> : copyFor(id)[0]}</em>
      </span>
      <span className="prVerso"><Favorite id={id}/><b>{memberIndex.get(id)!.en}</b></span>
    </button>
    <span>{L('눌러서 뒤집기', 'Tap to turn over', 'タップして裏返す')}</span>
  </div>
}
function Page({no, index,zoom}: {no:number;index:number;zoom:Zoom}) {
  const id=issueMember(no), member=memberIndex.get(id)!, [title,caption]=copyFor(id)
  if(index===0) return <Cover no={no} zoom={zoom}/>
  if(index===1) return <div className="prEssay">
    <div className="prCap"><span>FROM A WAV</span><span>01</span></div>
    <div><i>{title}</i><p>{caption}</p></div>
    <div><b>{nameFor(id)} <Favorite id={id}/></b><small>{member.en.toUpperCase()}</small></div>
  </div>
  if(index===4) return <Insert id={id} zoom={zoom}/>
  if(index===6) return <div className="prColophon">
    <div className="prCap"><span>CONTACT SHEET</span><span>06</span></div>
    <div className="prContact">{[0,1,2].map(i=><div key={i}><button className="prEnlarge" aria-label={enlarge(i)} onClick={()=>zoom(i,3)}><Print id={id} pos={i}/></button><small>{pad(i+1)}</small></div>)}</div>
    <div className="prCredit"><i>{member.en}</i><span>{nameFor(id)}</span></div>
    <a href={editionUrl(id)}>{L('화보 모아 보기','Browse the photo archive','写真集を見る')}</a>
  </div>
  if(index===lastPage) return <div className="prEnd">
    <div className="prCap"><span>THE 24TH HAUS</span><span>{issueDate(no)}</span></div>
    <i>{title}</i><div><span className="prCode"/><small>WAV EDITIONS &nbsp; / &nbsp; {pad(no+1)}</small></div>
  </div>
  const pos=index===2?1:index===3?2:3
  return <div className="prPlate">
    <button className="prEnlarge" aria-label={enlarge(pos)} onClick={()=>zoom(pos)}><Print id={id} pos={pos}/></button>
    <div className="prCap"><span>{member.en.toUpperCase()}</span><span>{pad(index)}</span></div>
  </div>
}

function Shelf({now,file,read,monthly,year}: {year:()=>void;monthly:Props['monthly'];now:number;file:Record<number,Leaf>;read:(n:number)=>void}) {
  const cycle=Math.max(0,Math.floor(now/24))
  const [selected,choose]=useState(cycle)
  const collected=Object.keys(file).map(Number).filter(n=>n<=now && file[n].bound)
  const count=new Set(collected.map(n=>issueMember(n))).size
  return <div className="prLibrary" data-testid="bookcase">
    <div className="prCount"><i>{L('내 방 책장','My bookshelf','本棚')}</i>
      <span>{count} / 24</span></div>
    <div className="prWood">
      {order.map((id,i)=>{
        const n=collected.filter(x=>issueMember(x)===id).pop()
        return n===undefined ? <span className="prSlot" key={id}/> :
          <button key={id} className="prSpine" style={ink(id)} title={titleFor(n)} onClick={()=>read(n)}
            aria-label={nameFor(id)+' '+titleFor(n)}><span>{pad(i+1)}</span></button>
      })}
      {count===24&&<img className="prMark" src={asset('media/haus/mark.webp')} alt="tripleS"/>}
    </div>
    <div className="prRule">
      <span>{count===24 ? L('24권을 모두 모았어요','All 24 collected','全24冊揃いました') :
        L('매주 월요일 발행', 'Published Mondays', '月曜発行')}</span>
      {cycle>0&&<select value={selected} aria-label={L('시리즈','Volume','シリーズ')} onChange={e=>choose(Number(e.target.value))}>
        {Array.from({length:cycle+1},(_,i)=><option key={i} value={i}>Vol {pad(i+1)}</option>)}
      </select>}
      <span>{L('이 기기에 저장','On this device','この端末に保存')}</span>
    </div>
    <button className="yearBook18" onClick={year}>MY 2026 WITH tripleS</button>
    <YearShelf read={monthly}/>
    <OnShelf/>
    <div className="prGrid">
    {order.map((id,i)=>{
      const no=selected*24+i
      const badge = no>now?L('미리보기','Preview','試し読み'):file[no]?.bound?L('소장','On shelf','所蔵'):
        file[no]?.opened?L('이어서 읽기','Resume','続きを読む'):L('포장 뜯기','Delivery','未開封')
      return <button key={id} data-book={no} style={ink(id)} onClick={()=>read(no)}>
        <span className="prThumb"><Favorite id={id}/></span>
        <span><b>{nameFor(id)}</b><small>{issueDate(no)}</small></span>
        <span>{badge}</span>
      </button>
    })}
    </div>
  </div>
}

export default function BookRoom({today,panel,member,issue,close,monthly,year}:Props) {
  const now=schedule(today)
  const [no,select]=useState(()=>weekFor(Math.max(0,now),panel==='press'?member:undefined,issue))
  const id=issueMember(no), {file,temporary}=useBooks(), book=file[no]
  const [library,browse]=useState(panel==='shelf')
  const [page,move]=useState(book?.page ?? 0)
  const [loupe,inspect]=useState<{start:number;count:number}>()
  const [wide,resize]=useState(spreads)
  const [tools,menu]=useState(false)
  const [direction,turn]=useState('open')
  
  const preview=no>now, parcel=!library && !preview && !book?.opened
  const start=wide && page>0 && page<lastPage ? page - (page%2===0 ? 1 : 0) : page
  const pair=wide && start>0 && start<lastPage
  const visible=pair?[start,start+1]:[start]
  const marks=book?.marks||[]
  const surface=useRef<HTMLDialogElement>(null), press=useRef(0)
  const drawer=useRef<HTMLDivElement>(null)
  const caption=L('책갈피와 메모','Bookmarks & notes','しおりとメモ')
  const shelf=L('내 방 책장','My bookshelf','本棚')
  useEffect(()=>{
    const d=surface.current!
    d.showModal()
    const check=()=>resize(spreads())
    window.addEventListener('resize',check)
    return ()=>{window.removeEventListener('resize',check); d.close()}
  },[])
  useLayoutEffect(()=>{
    if(surface.current)surface.current.scrollTop=0
    if(tools) drawer.current?.querySelector('textarea')?.focus({preventScroll:true})
  },[tools,library,no,parcel])
  function seeShelf(){
    menu(false);browse(true)
  }
  function read(n:number){
    menu(false);browse(false); select(n);move(file[n]?.page||0);turn('open')
  }
  function go(n:number){
    if(n<0 || n>lastPage)return
    turn(n>page?'forwards':'backwards')
    menu(false);move(n)
    if(!preview) annotate(no,today,{page:n})
    sound('rustle', n>page ? .22 : -.22, true)
  }
  function bind(){
    annotate(no,today,{page:lastPage,bound:true})
    sound('frame')
    seeShelf()
  }
  function prev(){if(start>0)go(start-1)}
  function next(){if(start<lastPage)go(start+visible.length)}
  const label = L('이번 호','Current issue','最新号')
  const focus = visible.includes(page)?page:start
  const tag = (n:number)=>marks.includes(n)
  const flag=(i:number)=>{
    annotate(no,today,{marks:tag(i)?marks.filter(n=>n!==i):[...marks,i]})
    sound('switch')
  }
  const heads = [L('표지','Cover','表紙'), L('여는 글','Introduction','はじめに'),'01','02',
    L('부록','Insert','付録'),'03', L('사진 모아 보기','Photo index','写真一覧'),L('뒤표지','Back cover','裏表紙')]
  const save=L('책장에 꽂기','Add to shelf','本棚に入れる')
  return <dialog className="prDesk" ref={surface} aria-label="WAV EDITIONS" style={ink(id)}
    data-testid="print-studio" data-member={id} data-mode={library?'shelf':parcel?'delivery':'read'}
    onCancel={e=>{e.preventDefault();e.stopPropagation(); if(tools)menu(false);else close()}}
    onKeyDown={e=>{
      if(tools||library||parcel||e.target instanceof HTMLTextAreaElement)return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        if(e.key==='ArrowRight')next()
        else prev()
      }
    }}>
    <div className="prBar" inert={tools}>
      <div><b>WAV EDITIONS</b><small>{library?'HAUS':(preview?L('미리보기','Preview','試し読み')+' / ':'')+pad(no+1)+'　'+issueDate(no)}</small></div>
      {library ? <button onClick={()=>read(Math.max(0,now))}>{label}</button> :
        <button onClick={seeShelf}>{shelf}</button>}
      <button onClick={close}>{L('닫기','Close','閉じる')}</button>
    </div>
    {temporary && <p role="alert">{L('저장 공간이 부족하거나 차단되어 이번 창에서만 유지돼요','Storage unavailable. Changes last until this tab closes.','このタブを閉じると変更は失われます')}</p>}
    {library?<Shelf year={year} monthly={monthly} now={now} read={read} file={file}/> :
      parcel?<Wrap key={no} no={no} receive={()=>{move(0); annotate(no,today,{opened:true})}}/>:
      <>
        <div className="prStage" inert={tools}>
          <div key={no+'-'+start} className="prVolume" data-turn={direction}
            onTouchStart={e=>{press.current=e.touches.length===1?e.touches[0].clientX:NaN}}
            onTouchEnd={e=>{
              const dx=e.changedTouches[0].clientX-press.current
              if(dx>44)prev()
              if(dx< -44)next()
            }}
            data-wide={String(pair)}>
            {visible.map(n=><div className="prPage" data-leaf={n} key={n}
              onClick={()=>{ if(!tools&&page!==n) {move(n); if(!preview)annotate(no,today,{page:n})} }}>
              <Page index={n} no={no} zoom={(start,count=4)=>inspect({start,count})}/>
              <button className="prRibbon" aria-label={L('책갈피','Bookmark','しおり')+' '+pad(n+1)}
                aria-pressed={tag(n)} onClick={ev=>{ev.stopPropagation();move(n);flag(n)}}>
                {tag(n)? <Favorite id={id} decorative/> : '+'}
              </button>
            </div>)}
          </div>
        </div>
        <div className="prFeet" inert={tools}>
          <div className="prStatus">
            <span aria-live="polite">{pad(start+1)}{pair?' – '+pad(start+2):''} / 08</span>
            <div className="prTicks">{heads.map((s,i)=>
              <button key={i} onClick={()=>go(i)} aria-label={pad(i+1)+' '+s}
                aria-current={visible.includes(i)?'page':undefined} data-saved={tag(i) || !!book?.notes[i]} />)}
            </div>
            <button onClick={()=>menu(true)} data-testid="book-notes">{caption}</button>
          </div>
          <div className="prNav">
            <button onClick={prev} disabled={start===0}>{L('이전','Previous','前へ')}</button>
            {start===lastPage?
              <button className="prMain" data-testid="book-bind" onClick={preview||book?.bound?seeShelf:bind}>
                {preview||book?.bound?shelf:save}
              </button>:
              <button className="prMain" data-testid="book-next" onClick={next}>
                {start===0?L('펼치기','Open','開く'):L('다음','Next','次へ')}
              </button>}
          </div>
        </div>
        {tools&&<div className="prShade" onClick={e=>{if(e.target===e.currentTarget)menu(false)}}>
          <div ref={drawer} className="prDrawer" role="region" aria-label={caption}>
            <div className="prRule"><b>{caption}</b><button onClick={()=>menu(false)}>{L('완료','Done','完了')}</button></div>
            <div className="prChoices">{visible.map(i=><button key={i} onClick={()=>move(i)} aria-pressed={focus===i}>{pad(i+1)} / {heads[i]}</button>)}
              <button aria-pressed={tag(focus)} onClick={()=>flag(focus)}>{tag(focus)?L('책갈피 빼기','Unmark','しおりを外す'):L('책갈피 꽂기','Mark','しおりを挟む')}</button>
            </div>
            <textarea aria-label={L('메모','Note','メモ')} maxLength={400} value={book?.notes[focus]||''}
              placeholder={L('이 페이지에서 기억하고 싶은 순간','What would you like to remember?','このページに残したいこと')}
              onChange={e=>annotate(no,today,{notes:{...book?.notes,[focus]:e.target.value}})}/>
            <div className="prRule"><small>{temporary?L('임시 메모','Temporary','一時保存'):L('이 브라우저에 자동 저장','Saved in this browser','このブラウザに自動保存')}</small>
              <span>{book?.notes[focus]?.length||0} / 400</span></div>
            {heads.map((s,i)=> tag(i)||book?.notes[i]?<button className="prJump" key={i} onClick={()=>go(i)}>
              {pad(i+1)} &nbsp; {s}<span>{book?.notes[i] || ' '}</span>
            </button>:null)}
          </div>
        </div>}
      </>}
    {loupe&&<PrintGlass {...loupe} id={id} close={()=>inspect(undefined)}/>}
  </dialog>
}
