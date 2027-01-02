import {L} from '../../i18n/inline183'
import {Source183} from '../../components/Sources183'
import {side} from '../desktop/session'
import './quantity.css'
import {selectionImage210} from './portrait210'
import {useEffect,useState} from 'react'
import { Check, Heart } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { dateText } from '../../app/dates'
import { adjustQuantity, quantity, toggleItem, useWav } from '../../app/wavState'
import { memberIndex } from '../../data/catalog'
import { media } from '../../data/DataSyncService'
import type { Objekt } from '../../data/model'
import { t } from '../../i18n/locale'
import { memberNames, recordText } from '../../i18n/records'
import { LazyImage, Modal, TextLink } from '../../components/ui'
import { HolographicObjektCard } from '../hologram/HolographicObjektCard'

const CardNote=lazy(()=>import('../issues/CardNote'))
const Family=lazy(()=>import('./Family'))
const EditionTrace=lazy(()=>import('../market/Market').then(m=>({default:m.EditionTrace})))
const Price=lazy(()=>import('./Prices185'))
const OpticalViewer=lazy(()=>import('../hologram/OpticalObjektViewer'))

function ObjektActions({ item }: {item:Objekt}) {
  const state=useWav(), owned=!!state.owned[item.id], wish=!!state.wish[item.id]
  const n=quantity(state,item.id)
  return <><div className="card-actions">
    <button type="button" aria-label={t('{0} 소장 {1}',item.title,t(owned?'해제':'등록'))} aria-pressed={owned} onClick={()=>{if(n<=1)toggleItem('owned',item.id)}} disabled={n>1}><Check size={15} aria-hidden/>{owned?t('소장 중'):t('소장')}</button>
    <button type="button" aria-label={t('{0} 위시 {1}',item.title,t(wish?'해제':'등록'))} aria-pressed={wish} onClick={()=>toggleItem('wish',item.id)}><Heart size={15} aria-hidden/>{wish?t('위시 등록됨'):t('위시')}</button>
  </div>
  {owned&&<div className="wavQty"><button disabled={n<=1} aria-label={item.title+' −1'} onClick={()=>adjustQuantity(item.id,-1)}>−</button><output>× {n}</output><button disabled={n>=999} aria-label={item.title+' +1'} onClick={()=>adjustQuantity(item.id,1)}>+</button></div>}</>
}
export function ObjektCard({ item, open, readOnly=false,choice }: {choice?:React.ReactNode;item:Objekt;open:()=>void;readOnly?:boolean}) {
  return <article className="media-card objekt-card">
    <button type="button" className="media-hit" aria-label={t('{0} 열기',recordText(item.title))} onClick={()=>{if(readOnly||!side(item))open()}}><HolographicObjektCard klass={item.klass}><LazyImage as="span" src={selectionImage210(item)??item.image} backup={item.original} alt={recordText(item.title)} label={item.serial} accent={item.colour || memberIndex.get(item.members[0])?.room.accent}/></HolographicObjektCard></button>
    <div className="media-info"><div className="mini-meta">{item.season}<span>{item.klass}</span></div><h3><button type="button" onClick={()=>{if(readOnly||!side(item))open()}}>{recordText(item.title)}</button></h3>{!readOnly&&<ObjektActions item={item}/>}{choice}</div>
  </article>
}
export function ObjektModal({ item:initial,onClose,readOnly=false }: {item:Objekt;onClose:()=>void;readOnly?:boolean}) {
  const [showPrice,price]=useState(false)
  const [selected,pick]=useState<{root:string;item:Objekt}>()
  const item=selected?.root===initial.id?selected.item:initial
  useEffect(()=>{void import('../../app/activity').then(m=>m.openMedia('objekt')).catch(()=>{})},[item.id])
  const portrait=selectionImage210(item)
  const origin=media(item.original || item.image)
  return <Modal label={recordText(item.title)} onClose={onClose} className="objekt-modal">
    <Suspense fallback={<LazyImage src={portrait??item.image} alt={recordText(item.title)} label={item.serial}/>}><OpticalViewer key={item.id} item={portrait&&item.original?{...item,image:portrait}:item} readOnly={readOnly}/></Suspense>
    <div className="photo-caption"><div><p>{item.season} {item.klass} {item.serial}　{item.colour&&/^#[0-9a-f]{6}$/i.test(item.colour)&&<span><i className="recChip" style={{backgroundColor:item.colour}}/>{item.colour}</span>}</p><small>{memberNames(item.members) || t('단체 Objekt')}{item.date?t(' · 등록 {0}',dateText(item.date)):''}</small></div></div>
    {!readOnly&&<ObjektActions item={item}/>}<div className="inline-actions"><a className="button outline" href={'#/home/haus/mine?panel=frames&objekt='+encodeURIComponent(item.id)}>액자에 걸기</a><Source183 url={item.source} label={recordText(item.title)} group="Objekt"/>{origin && <TextLink href={origin} external>{t('고화질 원본')}</TextLink>}</div>
    <details className="priceFinder185" onToggle={e=>price(e.currentTarget.open)}>
      <summary>{L('판매 등록가 추이','Asking price history','出品価格の推移')}</summary>
      {showPrice&&<Suspense fallback={<progress/>}><Price key={item.id} items={[item]} fixed={item}/></Suspense>}
    </details>
    {!readOnly&&<Suspense fallback={null}><CardNote key={item.id} item={item}/></Suspense>}
    <Suspense fallback={null}><Family key={item.id} item={item} initial={initial} readOnly={readOnly} choose={card=>pick({root:initial.id,item:card})}/></Suspense>
    <Suspense fallback={null}><EditionTrace key={item.id} id={item.id}/></Suspense>
  </Modal>
}
