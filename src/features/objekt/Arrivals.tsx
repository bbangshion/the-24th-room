import {useEffect,useMemo,useState} from 'react'
import {asset,media} from '../../data/DataSyncService'
import type {Objekt} from '../../data/model'
import {L} from '../os/common'
import './arrivals.css'

export type EditionSet={day:string;baseline:boolean;keys:Set<string>;seasons:string[]}

// The small manifest only selects known records. It supplies neither display HTML nor image URLs.
export function useEditionSet(rows:Objekt[],live:boolean) {
  const [note,set]=useState<EditionSet>()
  useEffect(()=>{
    if(!live)return
    const c=new AbortController()
    const timer=setTimeout(()=>c.abort(),6000)
    void fetch(asset('data/objekt-changes.json'),{cache:'no-cache',signal:c.signal})
      .then(r=>r.ok?r.json():null).then(d=>{
        if(c.signal.aborted||d?.schema!==1||!/^\d{4}-\d\d-\d\d$/.test(d.day)||typeof d.baseline!=='boolean'||
          !Array.isArray(d.keys)||!d.keys.length||d.keys.length>rows.length||!Array.isArray(d.seasons))return
        const keys=new Set<string>(d.keys)
        const matches=rows.filter(x=>keys.has(x.id))
        if(matches.length!==keys.size||keys.size!==d.keys.length)return
        const seasons=[...new Set(matches.map(x=>x.season))].filter(x=>d.seasons.includes(x))
        set({keys,seasons,day:d.day,baseline:d.baseline})
      }).catch(()=>{}).finally(()=>clearTimeout(timer))
    return ()=>{clearTimeout(timer);c.abort()}
  },[rows,live])
  return useMemo(()=>{
    if(!live||!rows.length)return
    const first=rows.find(r=>!!r.date)
    if(!first)return
    const fallback=()=>({keys:new Set(rows.filter(r=>r.date===first.date).map(x=>x.id)),day:first.date!,baseline:true,seasons:[]})
    const selection=note&&note.day>=first.date!?note:fallback()
    const cards=rows.filter(c=>selection.keys.has(c.id))
    if(!cards.length)return
    const examples:Objekt[]=[]
    for(const card of cards){
      if(card.image&&!examples.some(s=>s.members[0]===card.members[0])) examples.push(card)
      if(examples.length===3)break
    }
    return {...selection,examples,names:[...new Set(cards.map(c=>c.season))],members:new Set(cards.flatMap(c=>c.members)).size}
  },[rows,note,live])
}
export function Arrivals({set,active,toggle}:{set:NonNullable<ReturnType<typeof useEditionSet>>;active:boolean;toggle:()=>void}){
  const list=set.seasons.length?set.seasons:set.names
  return <button className="obArrival" type="button" data-testid="objekt-arrivals" onClick={toggle} aria-pressed={active}>
    <span className="obSeason">
      <small>{set.seasons.length?L('새 시즌','New season','新シーズン'):set.baseline?L('최근 발행','Latest release','最新発行'):L('새로 등록','New additions','新着')}
        <time dateTime={set.day}>{set.day.replaceAll('-','.')}</time>
      </small>
      <strong>{list[0]}{list.length>1&&' +'+(list.length-1)}</strong>
      <span>{L('에디션 '+set.keys.size+'개',set.keys.size+' editions',set.keys.size+'点')}{set.members>0&&
        <span>{L('멤버 '+set.members+'명',set.members+' members','メンバー '+set.members+'人')}</span>}</span>
    </span>
    <span className="obFan" aria-hidden="true">{set.examples.map(c=>
      <img key={c.id} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}} src={media(c.image)}/>)}</span>
    <span className="obPick">{active?L('모아보기 해제','Show all','解除'):L('모아보기','View set','まとめて見る')}</span>
  </button>
}
