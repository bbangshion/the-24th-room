import {useMemo,useState} from 'react'
import {local,selectionImage210} from './portrait210'
import {nameFor,recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {currentPortrait} from '../../data/currentPortrait'
import {LazyImage} from '../../components/ui'
import type {MemberId,Objekt} from '../../data/model'

export function useSelection210(items:Objekt[],favorites:MemberId[]){
 return useMemo(()=>{
  const cards=new Map<MemberId,Objekt>()
  for(const card of items)if(selectionImage210(card))cards.set(card.members[0],card)
  const order=new Set<MemberId>([...favorites,'S23','S20','S12','S10',...local.values()])
  const all=[...order].flatMap(id=>cards.get(id)??[])
  // Keep the cover above the controls in place during the first archive fetch.
  // Preview portraits are never counted as catalogue entries or owned cards.
  const known=new Set(local.values())
  const preview=[...order].filter(id=>known.has(id))
  return {all,preview,keys:new Set(all.map(item=>item.id))}
 },[items,favorites])
}

type Props={preview:MemberId[];cards:Objekt[];active:boolean;toggle:()=>void;open:(item:Objekt)=>void}
export function Selection210({preview,cards,active,toggle,open}:Props){
 const [sheet,setSheet]=useState(0)
 const available=cards.length>0
 const size=cards.length||preview.length
 if(!size)return null
 const pages=Math.ceil(size/4),n=sheet%pages
 const count=String(pages).padStart(2,'0')
 return <section className="obIssue210" data-catalog={available?'linked':'preview'} aria-label={L('도감 표지 모음','Catalogue covers','図鑑の表紙')}>
  <div className="obIntro210">
   <small>tripleS <i aria-hidden="true"/> {cards[0]?.season??L('표지 모음','Cover series','表紙コレクション')}</small>
   <h2>WAV <em>Selection</em></h2>
   <p>{L('바인더 첫 장에 간직하고 싶은 얼굴들','Faces to keep on the first page of your binder','バインダーの最初のページに飾りたい笑顔')}</p>
   <button className="obSet210" disabled={!available} type="button" aria-pressed={active} onClick={toggle}>
    {!available?L('표지 미리보기','Cover preview','表紙プレビュー'):active?L('전체 도감 보기','Full catalogue','図鑑に戻る'):L('표지 '+cards.length+'장 보기','View '+cards.length+' covers','表紙'+cards.length+'枚を見る')}
   </button>
  </div>
  <div className="obLeaves210" aria-live="polite">
   {Array.from({length:Math.min(4,size-n*4)},(_,offset)=>{
    const i=n*4+offset,card=cards[i]
    const member=card?.members[0]??preview[i]
    const portrait=currentPortrait(member)
    const serial=card?.serial??portrait.credit.split(' ').at(-1)!
    return <button type="button" key={member} disabled={!card} onClick={()=>card&&open(card)}
      aria-label={card?recordText(card.title):nameFor(member)+' '+serial}>
     <LazyImage as="span" src={card?selectionImage210(card):portrait.high} backup={card?.image} alt="" label={serial}/>
     <span className="obCaption210">{nameFor(member)}<small>{serial}</small></span>
    </button>
   })}
  </div>
  {pages>1&&<div className="obTurn210">
   <span>{String(n+1).padStart(2,'0')} / {count}</span>
   <button type="button" onClick={()=>setSheet((n+1)%pages)}>{n===pages-1?L('첫 장','First page','最初のページ'):L('다음 장','Next page','次のページ')}</button>
  </div>}
 </section>
}
