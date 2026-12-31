import {useMemo,useState} from 'react'
import {useStock185 as useWav} from './linked185'
import {href} from '../../app/routes'
import type {MemberId,Objekt} from '../../data/model'
import {nameFor,recordText} from '../../i18n/records'
import {L,MemberSelect,num,storageWarning,useLocal} from '../os/common'
import {draftKey} from '../records/collection'
import {draft182,group182,picks182,type Goal182,type PlanMode} from './plan182'
import './plan182.css'

type Props={items:Objekt[];open:(c:Objekt)=>void}
export default function Planner182({items,open}:Props){
 const w=useWav()
 const [saved,save,issue]=useLocal<unknown>('goal182','')
 const [mode,change]=useState<PlanMode>(()=>typeof saved==='string'&&saved.startsWith('["solo",')?'solo':'line'),[member,choose]=useState(''),[season,filter]=useState('')
 const [key,select]=useState(''),[state,scope]=useState('any')
 const seasons=useMemo(()=>Array.from(new Set(items.map(c=>c.season))).filter(Boolean),[items])
 const groups=useMemo(()=>group182(items,w,mode,member,season),[items,w.owned,w.wish,w.copies,mode,member,season])
 const started=groups.filter(g=>g.missing.length&&g.missing.length<g.cards.length)
 const done=groups.filter(g=>!g.missing.length)
 const rows=state==='started'?started:state==='done'?done:state==='one'?started.filter(g=>g.missing.length===1):groups
 const pin=rows.find(g=>g.key===saved)
 const goal=rows.find(g=>g.key===key)||pin||rows[0]
 function label(g:Goal182){return [mode==='solo'?nameFor(g.label as MemberId):g.label,g.season,g.klass].join(' ')}
 return <div className="ledger181 plan182">
  <p>{L('같은 카드를 여러 장 모아도 세트에서는 한 칸만 채워져요','Each edition fills one spot, even if you have extra copies','図鑑の2種類以上の組を集計　重複は1種類として計算')}</p>
  <div className="tools181">
   {(['line','solo'] as const).map((x,i)=><button key={x} aria-pressed={mode===x} onClick={()=>{change(x);select('')}}>{i?L('멤버별 시즌','Solo sets','メンバー別シーズン'):L('같은 번호','Same code','同じ番号')}</button>)}
   <MemberSelect all id={member} onChange={v=>{choose(v);select('')}}/>
   <select aria-label={L('세트 시즌','Set season','セットのシーズン')} value={season} onChange={e=>{filter(e.target.value);select('')}}>
    <option value="">{L('모든 시즌','All seasons','全シーズン')}</option>{seasons.map(s=><option key={s}>{s}</option>)}
   </select>
  </div>
  <div className="tools181 count182">{[
   ['any',L('전체','All','すべて'),groups.length],['started',L('수집 중','Collecting','収集中'),started.length],
   ['one',L('한 장 남음','One left','残り1枚'),started.filter(g=>g.missing.length===1).length],['done',L('완성','Complete','完成'),done.length],
  ].map(([v,s,n])=><button key={v} aria-pressed={state===v} onClick={()=>{scope(String(v));select('')}}>{s} {num(Number(n))}</button>)}</div>
  {goal?<><select className="goal182" aria-label={L('수집 목표','Collection goal','収集目標')} value={goal.key} onChange={e=>select(e.target.value)}>
    {rows.map(g=><option key={g.key} value={g.key}>{saved===g.key?L('고정  ','Pinned  ','固定  '):''}{label(g)}　{g.cards.length-g.missing.length}/{g.cards.length}</option>)}
   </select>
   <div className="tools181"><strong>{goal.cards.length-goal.missing.length} / {goal.cards.length}</strong><span>{L('여분','Extras','余分')} {goal.copies-goal.cards.length+goal.missing.length}</span>
   <button aria-pressed={saved===goal.key} onClick={()=>{select(goal.key);save(saved===goal.key?'':goal.key)}}>{saved===goal.key?L('목표 고정 해제','Unpin','固定を解除'):L('이 기기에 목표 고정','Pin on device','端末に固定')}</button></div>
   <progress className="goal182" value={goal.cards.length-goal.missing.length} max={goal.cards.length}/>
   {issue&&<p role="alert">{storageWarning()}</p>}
   {goal.missing.length?<ToTrade key={goal.key} goal={goal} items={items} open={open}/>:<p>{L('마지막 한 장까지 다 모았어요','Your set is complete','このセットは完成しました')}</p>}
  </>:<p>{L('이 조건에 맞는 세트가 없어요','No matching sets','該当する組がありません')}</p>}
 </div>
}

function ToTrade({goal,items,open}:Props&{goal:Goal182}){
 const w=useWav(),[warn,notice]=useState(false)
 const {wants,extras}=useMemo(()=>picks182(goal,items,w),[goal,items,w.owned,w.wish,w.copies])
 const [take,want]=useState<string[]>([]),[give,offer]=useState<string[]>([])
 const [cap,more]=useState([8,6])
 function send(){
  try{
   sessionStorage.setItem(draftKey,JSON.stringify(draft182(take,give,goal,items,w)))
   location.hash=href('my','trade',{draft:'catalog'})
  }catch{notice(true)}
 }
 function list(cards:Objekt[],selected:string[],set:(next:string[])=>void,index:number){
  if(!cards.length)return null
  const plus=index===1
  return <div className="pool182"><strong>{plus?L('교환에 내놓을 카드','Spare copies','交換に出す余分'):L('아직 못 모은 카드','Missing editions','不足カード')} <span>{num(cards.length)}</span></strong>
   {cards.slice(0,cap[index]).map(c=><div key={c.id}>
    <label><input type="checkbox" checked={selected.includes(c.id)} disabled={!selected.includes(c.id)&&selected.length>=24} onChange={e=>set(e.target.checked?[...selected,c.id]:selected.filter(id=>id!==c.id))}/>
    <span>{recordText(c.title)}{plus?'　+'+((w.copies?.[c.id]||1)-1):w.wish[c.id]?'　♥':''}</span></label>
    <button onClick={()=>open(c)} aria-label={recordText(c.title)+' '+L('카드 보기','View card','カードを見る')}>{L('보기','View','見る')}</button>
   </div>)}
   {cap[index]<cards.length&&<button onClick={()=>more(cap.map((n,i)=>i===index?n+16:n))}>{L('더 보기','More','もっと見る')}</button>}
  </div>
 }
 return <>
  {list(wants,take,want,0)}{list(extras,give,offer,1)}
  <p>{L('구하는 카드를 골라 교환표를 만들면 이전 초안만 바뀌어요','Pick the cards you want to update just the trade draft','希望カードを選択　所蔵とウィッシュを残し交換表の下書きのみ更新')}</p>
  <div className="tools181"><button disabled={!take.length} onClick={send}>{L('교환표 만들기','Make trade sheet','交換表を作成')}</button>
  <span>{L('구함','Want','希望')} {take.length}/24</span><span>{L('여분','Offer','提供')} {give.length}/24</span>
  <button onClick={()=>{want([]);offer([]);notice(false)}}>{L('선택 해제','Clear picks','選択解除')}</button></div>
  {warn&&<p role="alert">{L('고른 카드가 그대로 있는지, 이 기기에 저장할 수 있는지 확인해 주세요','Check selection and storage permission','選択と保存権限を確認してください')}</p>}
 </>
}
