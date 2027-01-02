import {useMemo,useState} from 'react'
import {local,selectionImage210} from './portrait210'
import {nameFor,recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {LazyImage} from '../../components/ui'
import type {MemberId,Objekt} from '../../data/model'

export function useSelection210(items:Objekt[],favorites:MemberId[]){
 return useMemo(()=>{
  const cards=new Map<MemberId,Objekt>()
  for(const card of items)if(selectionImage210(card))cards.set(card.members[0],card)
  const order=new Set<MemberId>([...favorites,'S23','S20','S12','S10',...local.values()])
  const all=[...order].flatMap(id=>cards.get(id)??[])
  return {all,keys:new Set(all.map(item=>item.id))}
 },[items,favorites])
}

type Props={cards:Objekt[];active:boolean;toggle:()=>void;open:(item:Objekt)=>void}
export function Selection210({cards,active,toggle,open}:Props){
 const [sheet,setSheet]=useState(0)
 if(!cards.length)return null
 const pages=Math.ceil(cards.length/4),n=sheet%pages
 const count=String(pages).padStart(2,'0')
 return <section className="obIssue210" aria-label={L('도감 표지 모음','Catalogue covers','図鑑の表紙')}>
  <div className="obIntro210">
   <small>tripleS <i aria-hidden="true"/> {cards[0].season}</small>
   <h2>WAV <em>Selection</em></h2>
   <p>{L('바인더 첫 장에 간직하고 싶은 얼굴들','Faces to keep on the first page of your binder','バインダーの最初のページに飾りたい笑顔')}</p>
   <button className="obSet210" type="button" aria-pressed={active} onClick={toggle}>
    {active?L('전체 도감 보기','Full catalogue','図鑑に戻る'):L('표지 '+cards.length+'장 보기','View '+cards.length+' covers','表紙'+cards.length+'枚を見る')}
   </button>
  </div>
  <div className="obLeaves210" aria-live="polite">
   {cards.slice(n*4,n*4+4).map(card=><button type="button" key={card.id} onClick={()=>open(card)} aria-label={recordText(card.title)}>
    <LazyImage as="span" src={selectionImage210(card)} backup={card.image} alt="" label={card.serial}/>
    <span className="obCaption210">{nameFor(card.members[0])}<small>{card.serial}</small></span>
   </button>)}
  </div>
  {pages>1&&<div className="obTurn210">
   <span>{String(n+1).padStart(2,'0')} / {count}</span>
   <button type="button" onClick={()=>setSheet((n+1)%pages)}>{n===pages-1?L('첫 장','First page','最初のページ'):L('다음 장','Next page','次のページ')}</button>
  </div>}
 </section>
}
