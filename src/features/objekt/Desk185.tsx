import {useEffect,useMemo,useRef,useState} from 'react'
import {LazyImage} from '../../components/ui'
import {kstDay,kstTimestamp,useToday} from '../../app/dates'
import type {Objekt} from '../../data/model'
import {useWav} from '../../app/wavState'
import {recordText} from '../../i18n/records'
import {href} from '../../app/routes'
import {L,num,storageWarning} from '../os/common'
import {validOwner} from '../trade/proof181'
import {draftKey} from '../records/collection'
import {bag185,count185,diff185,exported185,historyAt185,matches185,nickname185,peer185,type Entry185} from './collector185'
import {candidates184,maxFile184,page184,unique184,type Copy184} from './holdings184'
import {link185,ready185,useActive185} from './linked185'
import {origin185} from './origin185'
import type {Snapshot184} from './Cosmo183'
import './desk185.css'

type Props={snap:Snapshot184;items:Objekt[];open:(item:Objekt)=>void}
type Peer=Awaited<ReturnType<typeof peer185>>
type Data={kind:'peer';peer:Peer}|{kind:'past';day:string;rows:Copy184[];savedAt?:string}
type RowProps={list:Entry185[];open:Props['open'];copies:Map<string,Copy184>;selected?:string[];pick?:(ids:string[])=>void}
function Tiles({list,open,copies,selected,pick}:RowProps){
 const [visible,show]=useState(12)
 if(!list.length)return <p>{L('해당하는 카드가 없어요','No matching cards','該当カードがありません')}</p>
 return <>
  <div className="tiles185">{list.slice(0,visible).map(({item,tokens})=>{
    const id=item.id
    const title=recordText(item.title)
    const chosen=selected?.includes(id)
    return <div key={id}>
      <button type="button" className="tile185" onClick={()=>open(item)}>
       <LazyImage as="span" src={item.image} backup={item.original} alt="" label={item.serial}/>
       <span>{title}</span>
       <small>{tokens.slice(0,2).map(t=>copies.get(t)?.serial?'#'+copies.get(t)?.serial:'ID '+t).join(', ')}{tokens.length>2?' +'+(tokens.length-2):''}</small>
      </button>
      {pick&&selected&&<button type="button" className="choose185" disabled={!chosen&&selected.length>=24}
       aria-label={title+' '+L('교환표 선택','Select for trade','交換表に選択')} aria-pressed={!!chosen}
       onClick={()=>pick(chosen?selected.filter(x=>x!==id):[...selected,id])}>{chosen?L('선택됨','Selected','選択中'):L('담기','Pick','選択')}</button>}
    </div>
  })}</div>
  {visible<list.length&&<button className="more185" onClick={()=>show(visible+24)}>{L('더 보기','Show more','もっと見る')}　{num(visible)} / {num(list.length)}</button>}
 </>
}
function Comparison({snap,peer,open}:{snap:Snapshot184;peer:Peer;open:Props['open']}){
 const {wish}=useWav()
 const groups=useMemo(()=>matches185(snap.bag,peer.bag,snap.copies,peer.copies,peer.locks?.[0]??new Set(),peer.locks?.[1]??new Set(),wish),[snap,peer,wish])
 const [tab,select]=useState<'shared'|'only'|'missing'|'trade'>('trade')
 const [give,offer]=useState<string[]>([]),[take,want]=useState<string[]>([]),[error,fail]=useState(false)
 const enabled=!!peer.locks&&!!groups.take.length&&!!groups.give.length
 function send(){
  if(!enabled||!give.length||!take.length||!give.every(id=>groups.give.some(c=>c.item.id===id))||!take.every(id=>groups.take.some(c=>c.item.id===id)))return
  try{
   sessionStorage.setItem(draftKey,JSON.stringify({owned:give,wish:take}))
   link185(snap)
   location.hash=href('my','trade',{draft:'catalog'})
  }catch{fail(true)}
 }
 return <div className="comparison185">
   <div className="quoteName185"><strong>{snap.name} / {peer.other.nickname}</strong><span>tripleS　{num(count185(peer.bag.cards))}{L('장',' copies','枚')}</span></div>
   <div className="segments185 tabs185">
    <button aria-pressed={tab==='trade'} onClick={()=>select('trade')}>{L('교환 후보','Trade ideas','交換候補')}</button>
    <button aria-pressed={tab==='shared'} onClick={()=>select('shared')}>{L('함께 소장','Both','共通')} {num(groups.shared.length)}</button>
    <button aria-pressed={tab==='only'} onClick={()=>select('only')}>{L('나만 소장','Mine','自分のみ')} {num(groups.only.length)}</button>
    <button aria-pressed={tab==='missing'} onClick={()=>select('missing')}>{L('상대만 소장','Theirs','相手のみ')} {num(groups.missing.length)}</button>
   </div>
   {tab!=='trade'?<Tiles key={tab} list={groups[tab]} open={open} copies={tab==='missing'?peer.copies:snap.copies}/>:
    !peer.locks?<p>{L('잠금 여부를 확인하지 못해 교환 후보를 표시하지 않았어요','Trade suggestions need lock information','ロック情報がないため交換候補を表示できません')}</p>:<>
     <p>{L('상대에게 없는 카드 중 전송 가능한 여분만 보여드려요','Only unlocked, transferable duplicates that the other side lacks. Confirm interest with the other collector.','相手が未所持の譲渡可能な重複分です。交換の意思は直接ご確認ください')}</p>
     <h4>{L('내가 줄 수 있는 카드','I can offer','提供できるカード')}　{num(groups.give.length)}</h4>
     <Tiles key="give" list={groups.give} selected={give} pick={offer} open={open} copies={snap.copies}/>
     <h4>{L('내가 받을 수 있는 카드','I could request','希望できるカード')}　{num(groups.take.length)}</h4>
     <Tiles key="take" list={groups.take} selected={take} pick={want} open={open} copies={peer.copies}/>
     {enabled&&<><div className="line185"><button onClick={()=>{
      const n=Math.min(24,groups.give.length,groups.take.length)
      offer(groups.give.slice(0,n).map(c=>c.item.id));want(groups.take.slice(0,n).map(c=>c.item.id))
     }}>{L('위시 우선 자동 선택','Pick wishlist first','希望を優先して選択')}</button>
     <button className="cta185" onClick={send} disabled={!give.length||!take.length}>{L('교환표 만들기','Create sheet','交換表を作成')}　{give.length} / {take.length}</button></div>
     <small>{L('이 지갑으로 교환표 초안만 만들어요','Updates your draft using this wallet. No transfers are made.','このウォレットで下書きを更新します。送信は行いません')}</small></>}
     {!enabled&&<p>{L('서로 맞바꿀 여분이 아직 없어요','No two-way match yet','双方向の候補はまだありません')}</p>}
     {error&&<p role="alert">{storageWarning()}</p>}
    </>}
 </div>
}
function Past({snap,items,open,record}:Props&{record:Extract<Data,{kind:'past'}>}){
 const [tab,select]=useState<'past'|'added'|'removed'>('past')
 const data=useMemo(()=>{
  const {rows}=record
  const map=new Map(rows.map(r=>[r.id,r]))
  const delta=diff185(rows,[...snap.copies.values()])
  return {past:bag185(items,rows),added:bag185(items,delta.added),removed:bag185(items,delta.removed),map}
 },[record,snap,items])
 const current=ready185(snap)||!snap.view.account.total
 const bag=data[tab]
 return <div className="past185">
  <h4>tripleS　{record.savedAt?kstTimestamp(record.savedAt):record.day+'　23:59 KST'}</h4>
  <small>{record.savedAt?L('직접 불러온 파일과 비교한 결과예요','Compared with your saved file','保存ファイルとの比較です'):L('그날의 공개 기록으로 현재 소장 목록은 바뀌지 않아요','From the public history. Your current collection is unchanged.','当時の公開記録です。現在の所持には反映されません')}</small>
  <div className="segments185">
   <button aria-pressed={tab==='past'} onClick={()=>select('past')}>{L('그날 소장','Then','当時')} {num(count185(data.past.cards))}</button>
   {current&&!data.past.unmatched.length&&<>
    <button aria-pressed={tab==='added'} onClick={()=>select('added')}>{L('지금만','Now only','現在のみ')} {num(count185(data.added.cards))}</button>
    <button aria-pressed={tab==='removed'} onClick={()=>select('removed')}>{L('그때만','Then only','当時のみ')} {num(count185(data.removed.cards))}</button>
   </>}
  </div>
  {!!bag.unmatched.length&&<p>{L('도감과 연결되지 않은 카드','Unmatched copies','図鑑にないカード')} {num(bag.unmatched.length)}</p>}
  <Tiles key={tab} list={bag.cards} copies={tab==='added'?snap.copies:data.map} open={open}/>
 </div>
}
export default function Desk185({snap,items,open}:Props){
 const [pane,mode]=useState<'compare'|'past'|'save'|''>('')
 const [target,enter]=useState(''),[day,select]=useState(()=>kstDay(new Date(Date.now()-86400000)))
 const today=useToday(),account=snap.view.account
 const [data,show]=useState<Data>(),[error,fail]=useState(''),[busy,loading]=useState(false)
 const [progress,report]=useState(''),ref=useRef<AbortController|null>(null)
 const active=useActive185(),ready=ready185(snap)
 const linked=active?.view.account.owner===account.owner&&active?.view.account.block===account.block
 useEffect(()=>()=>{ref.current?.abort();ref.current=null},[])
 function stop(){ref.current?.abort();ref.current=null;loading(false);report('')}
 function switchTo(p:typeof pane){stop();fail('');show(undefined);mode(pane===p?'':p)}
 async function inspect(){
  stop();fail('');show(undefined)
  const ctl=ref.current=new AbortController(),timer=setTimeout(()=>ctl.abort(),135000)
  const ok=()=>ref.current===ctl&&!ctl.signal.aborted
  loading(true)
  try{
   const base=await origin185(ctl.signal)
   if(pane==='past'){
    const at=historyAt185(day,today)
    const rows=await candidates184(base,account.owner,ctl.signal,at)
    if(ok())show({kind:'past',day,rows})
   }else if(pane==='compare'&&ready){
    const peer=await peer185(base,target.trim(),items,account,ctl.signal,(n,total)=>{if(ok())report(num(n)+' / '+num(total))})
    if(ok())show({kind:'peer',peer})
   }
  }catch(e){
   if(ok())fail(e instanceof Error&&e.message||'request')
  }finally{
   clearTimeout(timer)
   if(ref.current===ctl){if(ctl.signal.aborted)fail('timeout');ref.current=null;loading(false);report('')}
  }
 }
 async function restore(file:File){
  stop();show(undefined);fail('')
  const ctl=ref.current=new AbortController()
  loading(true)
  try{
   if(file.size>maxFile184)throw Error()
   const doc=JSON.parse(await file.text())
   if(ctl.signal.aborted)return
   if(!doc||typeof doc.savedAt!=='string'||!Number.isFinite(Date.parse(doc.savedAt))||
    new Date(doc.savedAt).toISOString()!==doc.savedAt||Date.parse(doc.savedAt)>Date.now()+15000)throw Error()
   const page=page184(doc,account.owner,true),rows=unique184(page.copies)
   if(page.next||!rows.length||rows.length!==doc.objekts.length)throw Error()
   show({kind:'past',day:kstDay(new Date(doc.savedAt)),savedAt:doc.savedAt,rows})
  }catch{if(!ctl.signal.aborted)fail('file')}
  finally{if(ref.current===ctl){ref.current=null;loading(false)}}
 }
 function download(){
  const content=exported185([...snap.copies.values()],items,account.at)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(content)],{type:'application/json'}))
  link.download='WAV-Objekt-'+kstDay(new Date(account.at))+'.json'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 }
 const errors:Record<string,string>={
  absent:L('같은 닉네임을 찾지 못했어요','Exact nickname not found','該当する名前がありません'),
  ambiguous:L('정확한 지갑 주소로 다시 확인해 주세요','Use the exact wallet address','公開アドレスでご確認ください'),
  file:L('목록 저장으로 받은 JSON 파일을 선택해 주세요','Select the JSON from Save list','保存したJSONを選択してください'),
  self:L('서로 다른 지갑을 골라 주세요','Choose two different wallets','別のウォレットを選択してください'),
  day:L('어제까지의 날짜를 골라 주세요','Pick a day before today','昨日までの日付を選んでください'),
  partial:L('목록 일부가 누락돼 비교를 멈췄어요','Incomplete list. Comparison paused.','一部のカードを確認できませんでした'),
  slow:L('잠시 후 다시 조회해 주세요','Try again later','少し待ってからお試しください')
 }
 return <section className="desk185">
   <div className="segments185 main185">
    {ready&&<button aria-pressed={pane==='compare'} onClick={()=>switchTo('compare')}>{L('소장 비교','Compare','所持比較')}</button>}
    <button aria-pressed={pane==='past'} onClick={()=>switchTo('past')}>{L('지난 소장','History','過去の所持')}</button>
    {ready&&<button aria-pressed={pane==='save'} onClick={()=>switchTo('save')}>{L('연결과 백업','Use & save','連携と保存')}</button>}
   </div>
   {pane==='save'&&ready&&<div className="linkBox185">
    <p>{L('수집률과 세트, COMO 달력, 교환표에는 이 지갑을 쓰고 바인더와 HAUS에는 직접 등록한 카드도 함께 보여요','Use this wallet for progress, sets, COMO and trades. Your binder and HAUS also include manual cards.','収集率、セット、COMO、交換表にこのウォレットを使います。バインダーとHAUSでは手動登録分も表示します')}</p>
    <div className="line185"><button className="cta185" aria-pressed={linked} onClick={()=>link185(linked?undefined:snap)}>{linked?L('연결 해제','Disconnect','連携解除'):L('이 지갑 연결','Link this wallet','連携する')}</button>
    <button onClick={download}>{L('목록 저장','Save list','一覧を保存')}</button></div>
    <small>{L('연결은 새로고침 전까지 유지되고 저장한 파일은 지난 소장에서 열 수 있어요','Link lasts until reload. Open saved files in History.','再読み込みで解除します。保存ファイルは過去の所持で開けます')}</small>
   </div>}
   {(pane==='compare'||pane==='past')&&<form onSubmit={e=>{e.preventDefault();if(!busy)void inspect()}}>
    {pane==='compare'?<label>{L('비교할 WAV','Compare with','比較するWAV')}
     <input autoComplete="off" type="text" autoCapitalize="none" value={target} disabled={busy} onChange={e=>{enter(e.target.value);fail('');show(undefined)}} maxLength={51} placeholder={L('COSMO 닉네임 또는 공개 주소','COSMO nickname or address','COSMOの名前か公開アドレス')}/></label>:
     <label>{L('소장 날짜','Collection date','所持日')} KST
      <input type="date" min="2022-01-01" max={kstDay(new Date(Date.now()-86400000))} value={day} disabled={busy} onChange={e=>{select(e.target.value);fail('');show(undefined)}} required/></label>}
    {busy?<button type="button" key="stop" onClick={stop}>{L('멈추기','Stop','中止')}</button>:<button type="submit" key="start" className="cta185" disabled={pane==='compare'?!ready||!nickname185(target)&&!validOwner(target.trim()):!day||day>=today}>{pane==='compare'?L('비교하기','Compare','比較'):L('그날 보기','View date','表示')}</button>}
   </form>}
   {pane==='past'&&<div className="offline185">
    <label>{L('저장한 목록과 비교','Compare a saved list','保存した一覧と比較')}
    <input type="file" disabled={busy} accept=".json,application/json" onChange={e=>{
      const f=e.currentTarget.files?.[0];e.currentTarget.value=''
      if(f)void restore(f)
    }}/></label>
   </div>}
   {busy&&<p role="status">{L('확인하고 있어요','Checking','確認中')} {progress}</p>}
   {error&&<p role="alert">{errors[error]||L('기록을 확인하지 못했어요 지갑을 새로 조회한 뒤 시도해 주세요','Could not verify. Refresh the wallet and retry.','ウォレットを更新して再試行してください')}</p>}
   {data?.kind==='past'&&<Past key={data.savedAt||data.day} record={data} snap={snap} items={items} open={open}/>}
   {data?.kind==='peer'&&<Comparison snap={snap} peer={data.peer} open={open}/>}
 </section>
}
