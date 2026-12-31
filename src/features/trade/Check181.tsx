import {Source183} from '../../components/Sources183'
import {lazy,Suspense,useRef,useEffect,useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {L,num} from '../os/common'
import {checkProof181,validHash,validOwner,type Account181,type Proof181} from './proof181'
import './ledger181.css'
const Wallet182=lazy(()=>import('./Wallet182'))
const short=(v:string)=>v.slice(0,7)+'…'+v.slice(-5)

export default function Check181({attach}:{attach?:(value:string)=>void}){
 const [q,type]=useState(''),[busy,wait]=useState(false),[failure,fail]=useState(false)
 const [value,set]=useState<Account181|Proof181>()
 const pending=useRef<AbortController|null>(null)
 useEffect(()=>()=>{pending.current?.abort();pending.current=null},[])
 const hash=validHash(q.trim()),valid=hash||validOwner(q.trim())
 async function lookup(){
  if(pending.current||!valid)return
  const ctl=pending.current=new AbortController(),timer=setTimeout(()=>ctl.abort(),18000)
  wait(true);fail(false);set(undefined)
  try{
   const data=await checkProof181(q,ctl.signal)
   if(ctl===pending.current&&!ctl.signal.aborted)set(data)
  }catch{if(ctl===pending.current)fail(true)}
  finally{clearTimeout(timer);if(ctl===pending.current){pending.current=null;wait(false)}}
 }
 return <div className="ledger181">
  <p>{L('공개 주소나 거래 해시만 Base PublicNode로 보내요','Only public addresses or transaction hashes are sent to Base PublicNode','公開アドレスまたは取引ハッシュのみをBase PublicNodeに送信します')}</p><p>{L('시드 문구나 개인키는 절대 입력하지 마세요','Never enter a private key or seed phrase','秘密鍵やシードフレーズは入力しないでください')}</p>
  <form className="tools181" onSubmit={e=>{e.preventDefault();void lookup()}}>
   <input autoComplete="off" spellCheck={false} maxLength={72} aria-label={L('공개 주소 또는 거래 해시','Public address or transaction hash','公開アドレスまたは取引ハッシュ')} disabled={busy} value={q} placeholder="0x…" onChange={e=>{type(e.target.value);fail(false);set(undefined)}}/>
   <button disabled={!valid||busy}>{busy?L('확인 중','Checking','確認中'):hash?L('전송 확인','Check transfer','転送確認'):L('잔액 조회','Check balance','残高照会')}</button>
  </form>
  {q&&!valid&&<small>{L('0x로 시작하는 주소 42자 또는 거래 해시 66자를 확인해 주세요','Use a 42-character address or 66-character transaction hash starting with 0x','0xから始まる42文字のアドレス、または66文字の取引ハッシュ')}</small>}
  {failure&&<p role="status">{hash?L('발행이나 스핀, 실패한 거래를 제외하면 확인된 전송이 없어요','No confirmed Objekt transfer available mints, spins and failed transfers excluded','確定した通常の転送を確認できません　発行・スピン・失敗は対象外'):L('잔액을 불러오지 못했어요','Could not read balance please retry','残高を確認できませんでした')}</p>}
  {value&&('owner' in value?<div>
   <dl className="fig181"><div><dt>tripleS COMO</dt><dd>{num(value.como)}</dd></div>
    <div><dt>{L('전체 아티스트의 옵젝','All contract Objekts','契約内の全Objekt')}</dt><dd>{num(value.total)}</dd></div></dl>
   <small>{L('같은 카드도 한 장씩 세었어요','Duplicate copies count individually','重複も1枚ずつ数えます')}</small><small>{L('도감에 직접 적어 둔 수량은 그대로예요','Your catalogue stays unchanged','図鑑の枚数は変わりません')}</small>
  </div>:<div>
   <h4>{L('확정된 전송','Confirmed transfers','確認済み転送')}　{num(value.moves.length)}</h4>
   <div className="mov181">{value.moves.map((m,i)=><div key={i}><b>#{m.token}</b>　<span title={m.from}>{L('보낸 곳','From','送信元')} {short(m.from)}</span> <span title={m.to}>{L('받은 곳','To','宛先')} {short(m.to)}</span></div>)}</div>
   <p>{L('약속한 카드가 맞는지 상대방과 한 번 더 확인해 주세요','Transfer events only verify cards and both sides separately','転送記録のみ　カードや相手の履行は別途確認してください')}</p>
   <div className="tools181"><Source183 group="Base" label={L('전송 기록','Transfer','転送')+' '+short(value.hash)} url={'https://basescan.org/tx/'+value.hash}/>
   {attach&&<button type="button" onClick={()=>attach(value.hash)}>{L('기록에 해시 첨부','Attach transaction','取引を添付')}</button>}</div>
  </div>)}
  {value&&<small><Source183 group="Base" url={'https://basescan.org/block/'+value.block} label={'#'+num(value.block)}/>{kstTimestamp(new Date(value.at).toISOString())}</small>}
  {value&&'owner' in value&&<Suspense fallback={<progress/>}><Wallet182 key={value.owner+value.block} account={value}/></Suspense>}
 </div>
}
