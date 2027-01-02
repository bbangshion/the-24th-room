import { wording } from '../../i18n/wording.js'
import {cardPhoto} from '../wav70/images'
import {useMemo,useState,useRef} from 'react'
import {Linked185,useStock185} from './linked185'
import {href} from '../../app/routes'
import {useFeed} from '../../data/DataSyncService'
import type {Objekt} from '../../data/model'
import {Modal,LazyImage} from '../../components/ui'
import {L,read,write} from '../os/common'
import {nameFor} from '../../i18n/records'
import './binder.css'
import {selectionImage210} from './portrait210'

const key='binder.1'
type Album={title:string;slots:string[]}
function restore():Album[]{
 const stored=read<unknown>(key,null)
 if(Array.isArray(stored)&&stored.length&&stored.every(a=>typeof a?.title==='string'&&Array.isArray(a.slots)&&a.slots.length===9&&a.slots.every((s:unknown)=>typeof s==='string')))return stored
 return [blank()]
}
function blank(){return {title:'',slots:Array<string>(9).fill('')}}
async function poster(title:string,no:number,rows:(Objekt|undefined)[]){
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1650
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#141315';ctx.fillRect(0,0,1080,1650)
 ctx.fillStyle='#e0b999';ctx.font='24px sans-serif'
 ctx.fillText('THE 24TH PLATFORM     /     OBJEKT',54,58)
 ctx.fillText('Nº '+String(no).padStart(2,'0'),930,58,108)
 ctx.font='48px Georgia, serif';ctx.fillStyle='#fff5eb';ctx.fillText(title,54,123,970)
 let failed=0
 await Promise.all(rows.map(async(card,i)=>{
  const x=54+i%3*330,y=168+Math.floor(i/3)*481
  ctx.fillStyle='#242123';ctx.fillRect(x,y,312,430)
  if(!card)return
  ctx.fillStyle='#e6c9ad';ctx.font='22px sans-serif';ctx.fillText(card.title,x,y+459,312)
  try{
   const img=await cardPhoto(card)
   if(!img)throw Error()
   const scale=Math.min(312/img.width,430/img.height),w=img.width*scale,h=img.height*scale
   ctx.drawImage(img,x+(312-w)/2,y+(430-h)/2,w,h)
  }catch{
   failed++;ctx.font='42px Georgia';ctx.fillStyle='#e6c9ad';ctx.fillText(card.serial,x+30,y+220,250)
  }
 }))
 const a=document.createElement('a')
 a.download='WAV-Binder-'+no+'.png';a.href=canvas.toDataURL('image/png');a.click()
 return failed
}
export default function Binder(){
 const feed=useFeed('archive'),{owned}=useStock185(true)
 const origin=useRef<[number,number]|undefined>(undefined)
 const [reverse,turn]=useState(false)
 const [book,set]=useState(restore),[page,go]=useState(0),[slot,pick]=useState(-1),[query,search]=useState(''),[limit,more]=useState(24)
 const [busy,wait]=useState(false),[note,say]=useState(''),[saved,ok]=useState(true)
 const data=useMemo(()=>new Map(feed.value.objekts.filter(c=>owned[c.id]).map(c=>[c.id,c])),[feed.value.objekts,owned])
 const current=book[page],cards=current.slots.map(id=>data.get(id))
 const matches=[...data.values()].filter(c=>[c.title,c.season,c.serial,...c.members,...c.members.map(m=>nameFor(m))].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const label=L('나의 바인더','My binder','マイバインダー')
 function commit(next:Album[]){set(next);ok(write(key,next));say('')}
 function update(changes:Partial<Album>){commit(book.map((b,i)=>i===page?{...b,...changes}:b))}
 function place(id:string){
  const slots=current.slots.slice(),at=slots.indexOf(id)
  if(id&&at>=0)slots[at]=slots[slot]
  slots[slot]=id;update({slots});pick(-1)
 }
 async function save(){
  wait(true);say('')
  try{const n=await poster(current.title||label,page+1,cards)
   if(n)say(L('이미지를 불러오지 못한 카드는 번호로 담았어요','Unavailable images were replaced with serials','読み込めない画像は番号で表示しました'))
  }catch{say(L('이미지를 저장할 수 없어요','Export failed','保存できませんでした'))}finally{wait(false)}
 }
 return <section className="binder30">
 <div className="album30"><Linked185 union/>
 <header><span>WAV COLLECTION</span><span>{String(page+1).padStart(2,'0')} / {book.length}</span></header>
 <input maxLength={36} aria-label={L('페이지 제목','Page title','ページ名')} placeholder={L('페이지 제목을 적어주세요','Name this page','ページ名を書く')} value={current.title} onChange={e=>update({title:e.target.value})}/>
 <div className="pockets30" data-reverse={reverse} key={page}
   onTouchStart={ev=>{const finger=ev.touches[0];origin.current=ev.touches.length===1?[finger.clientX,finger.clientY]:undefined}}
   onTouchCancel={()=>{origin.current=undefined}}
   onTouchEnd={ev=>{
    const first=origin.current, finger=ev.changedTouches[0];origin.current=undefined
    if(!first||!finger||Math.abs(finger.clientX-first[0])<65||Math.abs(finger.clientY-first[1])>40)return
    const back=finger.clientX>first[0],next=page+(back?-1:1)
    if(next>=0&&next<book.length){turn(back);go(next);say('')}
   }}>{cards.map((c,i)=><button key={i} aria-label={(i+1)+' '+(c?.title||L('카드 넣기','Add card','追加'))} onClick={()=>{search('');more(24);pick(i)}}>
 {c?<LazyImage as="span" src={selectionImage210(c)??c.image} backup={c.original} label={c.serial} alt={wording(c.title)}/>:<span>{current.slots[i]?L('소장 확인','Check card','所持確認'):<><small aria-hidden="true">{String(i+1).padStart(2,'0')}</small>＋</>}</span>}</button>)}</div>
 <footer><button disabled={!page} onClick={()=>{turn(true);go(page-1);say('')}}>{L('이전','Prev','前へ')}</button><span>{cards.filter(Boolean).length} / 9</span><button disabled={page+1===book.length} onClick={()=>{turn(false);go(page+1);say('')}}>{L('다음','Next','次へ')}</button></footer></div>
 <aside><div className="binderIntro210"><small>THE 24TH <i/> BINDER</small><h2>{label}</h2>
 <div className="bookCount210"><strong>{String(cards.filter(Boolean).length).padStart(2,'0')}</strong> / 09</div>
 <div className="bookProgress210" aria-hidden="true">{cards.map((card,index)=><i key={index} data-filled={!!card}/>)}</div></div>
 <a href="#/home/collection">{L('시즌별 소장 앨범','Season collection','シーズン別アルバム')}</a><p>{L('빈칸을 눌러 카드를 꽂아보세요 이미 꽂힌 카드를 고르면 두 카드의 자리가 바뀌어요','Choose a pocket and a card Pick a placed card to swap positions','ポケットを選んでカードを追加　配置済みのカードを選ぶと入れ替わります')}</p>
 <a href={href('objekt','catalog')}>{L('도감에서 소장 등록','Collect in catalogue','図鑑で登録')}</a>
 <button className="button" disabled={busy||!cards.some(Boolean)} onClick={save}>{busy?'PNG…':L('이미지 저장','Save PNG','画像保存')}</button>
 <button className="button outline" onClick={()=>{commit([...book,blank()]);go(book.length)}}>{L('페이지 추가','Add page','ページ追加')}</button>
 {book.length>1&&<button className="text-link" onClick={()=>{if(window.confirm(L('이 페이지만 삭제할까요?','Delete this page?','このページを削除しますか？'))){commit(book.filter((_,i)=>i!==page));go(Math.max(0,page-1))}}}>{L('페이지 삭제','Delete page','ページ削除')}</button>}
 <small role="status">{saved?L('이 기기에 자동 저장','Saved on this device','端末に自動保存'):L('저장 공간을 확인해 주세요','Storage unavailable','保存できません')}</small><p role="status">{note}</p></aside>
 {slot>=0&&<Modal label={L('소장 카드 선택','Choose a card','カード選択')} onClose={()=>pick(-1)}>
 <div className="choose30"><input type="search" aria-label={L('소장 카드 검색','Search collection','カード検索')} placeholder={L('멤버, 시즌, 번호','Member, season, number','メンバー、シーズン、番号')} value={query} onChange={e=>{search(e.target.value);more(24)}}/>
 {current.slots[slot]&&<button className="button outline" onClick={()=>place('')}>{L('칸 비우기','Clear pocket','外す')}</button>}
 {!matches.length&&<a href={href('objekt','catalog')}>{L('카드가 없어요 도감 열기','No cards Open catalogue','カードがありません。図鑑へ')}</a>}
 <div>{matches.slice(0,limit).map(c=><button key={c.id} onClick={()=>place(c.id)}><LazyImage as="span" src={selectionImage210(c)??c.image} backup={c.original} alt="" label={c.serial}/>{current.slots.includes(c.id)?'✓ ':''}{wording(c.title)}</button>)}</div>
 {matches.length>limit&&<button className="button outline" onClick={()=>more(limit+24)}>{L('더 보기','More','もっと見る')}</button>}</div></Modal>}
 </section>
}
