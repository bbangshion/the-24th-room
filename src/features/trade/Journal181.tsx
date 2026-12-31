import {useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {L,useLocal,storageWarning} from '../os/common'
import Check181 from './Check181'
import {slips181} from './proof181'

export default function Journal181({give,take,title}:{give:string[];take:string[];title:(id:string)=>string}){
 const [raw,save,failed]=useLocal<unknown>('trade.journal.181',[])
 const entries=slips181(raw)
 const [hash,attach]=useState(''),[note,write]=useState('')
 const [deleting,remove]=useState(0)
 return <section className="ledger181">
  <Check181 attach={attach}/>
  <div className="draft181">
   <h4>{L('내 교환 기록','My trade history','交換履歴')}　{entries.length} / 40</h4>
   <p>{L('현재 교환표의 선택과 메모를 이 기기에만 저장해요　소장 수량은 그대로예요','Saves this selection and note on this device only · no inventory changes','選択とメモはこの端末のみに保存　所持数の変更なし')}</p>
   <p>{L('보내기','Send','送る')} {give.length}　/　{L('받기','Receive','受け取る')} {take.length}</p>
   {hash&&<div className="tools181"><small>{hash.slice(0,11)}…{hash.slice(-7)}</small><button onClick={()=>attach('')}>{L('첨부 해제','Detach','添付解除')}</button></div>}
   <div className="tools181">
    <input maxLength={140} value={note} onChange={e=>write(e.target.value)} placeholder={L('메모 또는 거래 후기','Notes or feedback','メモ・感想')} aria-label={L('교환 메모','Trade note','交換メモ')}/>
    <button disabled={(!give.length&&!take.length&&!hash)||entries.length>=40} onClick={()=>{
     save([{at:Date.now(),give:[...give],take:[...take],hash,note:note.trim(),done:false},...entries]);write('');attach('')
    }}>{L('교환 기록 저장','Save entry','交換記録を保存')}</button>
   </div>
   {entries.length>=40&&<p>{L('기록을 하나 지운 뒤 새 기록을 추가해 주세요','Remove an entry to free space','古い記録を削除してください')}</p>}
   {failed&&<p role="alert">{storageWarning()}</p>}
   {entries.map((e,i)=><article key={e.at}>
    <small>{kstTimestamp(new Date(e.at).toISOString())}</small>
    {e.give.length>0&&<p>{L('보내기','Send','送る')}　{e.give.map(title).join(' · ')}</p>}
    {e.take.length>0&&<p>{L('받기','Receive','受け取る')}　{e.take.map(title).join(' · ')}</p>}
    {e.note&&<div>{e.note}</div>}
    <div className="tools181">
     {e.hash&&<a target="_blank" rel="noopener noreferrer" href={'https://basescan.org/tx/'+e.hash}>{L('첨부 전송','Transfer','転送記録')} ↗</a>}
     <button aria-pressed={e.done} onClick={()=>save(entries.map((v,j)=>j===i?{...v,done:!v.done}:v))}>{e.done?L('완료 표시됨','Marked complete','完了済み'):L('완료로 표시','Mark complete','完了にする')}</button>
     {deleting===e.at?<><button onClick={()=>{save(entries.filter((_,j)=>j!==i));remove(0)}}>{L('삭제 확인','Confirm deletion','削除を確定')}</button><button onClick={()=>remove(0)}>{L('취소','Cancel','キャンセル')}</button></>:<button onClick={()=>remove(e.at)}>{L('기록 삭제','Remove entry','記録を削除')}</button>}
    </div>
   </article>)}
  </div>
 </section>
}
