import {lazy,Suspense,useMemo,useState} from 'react'
import {L,num} from '../os/common'
import type {Objekt} from '../../data/model'
import {toneOf,neutral,type Filters} from './collection'
import './records.css'
const Compare=lazy(()=>import('./CompareLists'))
export default function CardTools({cards,filter,set,mode}:{cards:Objekt[];filter:Filters;set:(next:Filters)=>void;mode:string}){
 const [visible,toggle]=useState(false)
 const options=useMemo(()=>{
  const counts=new Map<string,number>()
  for(const row of cards)if(row.colour&&toneOf(row.colour)!=='unknown'){
   const hex=row.colour.toUpperCase()
   counts.set(hex,(counts.get(hex)||0)+1)
  }
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
 },[cards])
 const tones=[['all',L('모든 색','All colors','全色')],['red',L('빨강','Red','赤'),'#d34949'],['orange',L('주황','Orange','橙'),'#e09344'],['yellow',L('노랑','Yellow','黄'),'#edd55d'],['green',L('초록','Green','緑'),'#66b281'],['cyan',L('청록','Cyan','水色'),'#64bfcd'],['blue',L('파랑','Blue','青'),'#5783d5'],['purple',L('보라','Purple','紫'),'#a27cde'],['pink',L('핑크','Pink','ピンク'),'#db77b1'],['gray',L('무채색','Neutral','無彩色'),'#a8a8aa'],['unknown',L('미기록','Unknown','未記録')]]
 const active=Object.values(filter).some(x=>x!=='all')
 return <>
 <details className="recordFold cardTools">
 <summary>{L('색상 · 뒷면 · 소장 조건','Color, back & collection','色・裏面・所持')}{active?' ✓':''}</summary>
 <p>{L('도감에 기록된 색상값을 비슷한 색끼리 묶었어요. 실물 발행이나 의상 색을 뜻하지 않아요.','Colors group catalog metadata, not clothing or physical editions.','図鑑の色データを分類しました。衣装や実物版の表示ではありません。')}</p>
 <div className="recTools">{tones.map(([id,text,color])=><button key={id} aria-pressed={id===filter.tone} onClick={()=>set({...filter,tone:id,hex:'all'})}>{color&&<i className="recChip" style={{backgroundColor:color}}/>}{text}</button>)}</div>
 <div className="recTools">
 {filter.tone!=='unknown'&&<label>{L('색상값','Color value','色値')}{filter.hex!=='all'&&<i className="recChip" style={{backgroundColor:filter.hex}}/>}
 <select value={filter.hex} onChange={e=>set({...filter,hex:e.target.value})}><option value="all">{L('전체','Any','すべて')}</option>{options.filter(([hex])=>filter.tone==='all'||toneOf(hex)===filter.tone).map(([hex])=><option key={hex} value={hex}>{hex}</option>)}</select></label>}
 <label>{L('뒷면 이미지','Back image','裏面画像')}<select value={filter.back} onChange={e=>set({...filter,back:e.target.value})}><option value="all">{L('전체','Any','全て')}</option><option value="yes">{L('수록','Listed','収録')}</option><option value="no">{L('미수록','Unlisted','未収録')}</option></select></label>
 <label>{L('소장 조건','My collection','所持条件')}<select value={filter.stock} onChange={e=>set({...filter,stock:e.target.value})}><option value="all">{L('전체','Any','全て')}</option>{mode!=='owned'&&<><option value="missing">{L('미보유','Missing','未所持')}</option><option value="want">{L('미보유 위시','Missing wishes','未所持の希望')}</option></>}<option value="extra">{L('2장 이상','Duplicates','2枚以上')}</option></select></label>
 <button onClick={()=>set(neutral)}>{L('상세 조건 지우기','Clear details','詳細解除')}</button></div>
 </details>
 <details className="recordFold" onToggle={e=>toggle(e.currentTarget.open)}><summary>{L('두 컬렉션 비교','Compare collections','コレクション比較')} · {num(cards.length)}</summary>
 {visible&&<Suspense fallback={<progress/>}><Compare cards={cards}/></Suspense>}</details></>
}
