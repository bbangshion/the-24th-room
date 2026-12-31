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
  <p>{L('공개 주소 또는 전송 해시를 입력하면 Base PublicNode에서 조회해요　시드 문구와 개인키는 입력하지 마세요','Public addresses or transaction hashes only · sent to Base PublicNode · never enter secrets','公開アドレスまたは取引ハッシュのみ Base PublicNodeで照会 · 秘密鍵は入力しないでください')}</p>
  <form className="tools181" onSubmit={e=>{e.preventDefault();void lookup()}}>
   <input autoComplete="off" spellCheck={false} maxLength={72} aria-label={L('공개 주소 또는 거래 해시','Public address or transaction hash','公開アドレスまたは取引ハッシュ')} disabled={busy} value={q} placeholder="0x…" onChange={e=>{type(e.target.value);fail(false);set(undefined)}}/>
   <button disabled={!valid||busy}>{busy?L('확인 중','Checking','確認中'):hash?L('전송 확인','Check transfer','転送確認'):L('잔액 조회','Check balance','残高照会')}</button>
  </form>
  {q&&!valid&&<small>{L('0x로 시작하는 주소 42자 또는 거래 해시 66자를 확인해 주세요','Use a 42-character address or 66-character transaction hash starting with 0x','0xから始まる42文字のアドレス、または66文字の取引ハッシュ')}</small>}
  {failure&&<p role="status">{hash?L('확정된 일반 Objekt 전송을 확인할 수 없어요　민팅·스핀·실패 거래는 제외해요','No confirmed Objekt transfer available · mints, spins and failed transfers excluded','確定した通常の転送を確認できません　発行・スピン・失敗は対象外'):L('잔액을 확인하지 못했어요　잠시 후 다시 시도해 주세요','Could not read balance · please retry','残高を確認できませんでした')}</p>}
  {value&&('owner' in value?<div>
   <dl className="fig181"><div><dt>tripleS COMO</dt><dd>{num(value.como)}</dd></div>
    <div><dt>{L('계약 전체 Objekt','All contract Objekts','契約内の全Objekt')}</dt><dd>{num(value.total)}</dd></div></dl>
   <small>{L('Objekt 수량은 같은 계약의 다른 아티스트와 중복을 포함하며 내 도감에 반영되지 않아요','Includes duplicates and other artists in the same contract · catalogue unchanged','同じコントラクトの他アーティスト・重複を含みます　図鑑の変更なし')}</small>
  </div>:<div>
   <h4>{L('확정된 전송','Confirmed transfers','確認済み転送')}　{num(value.moves.length)}</h4>
   <div className="mov181">{value.moves.map((m,i)=><div key={i}><b>#{m.token}</b>　<span title={m.from}>{short(m.from)}</span> → <span title={m.to}>{short(m.to)}</span></div>)}</div>
   <p>{L('공개 전송 기록만 확인해요　카드 일치나 상대방의 이행은 직접 확인해 주세요','Transfer events only · verify cards and both sides separately','転送記録のみ　カードや相手の履行は別途確認してください')}</p>
   <div className="tools181"><a target="_blank" rel="noopener noreferrer" href={'https://basescan.org/tx/'+value.hash}>BaseScan ↗</a>
   {attach&&<button type="button" onClick={()=>attach(value.hash)}>{L('기록에 해시 첨부','Attach transaction','取引を添付')}</button>}</div>
  </div>)}
  {value&&<small>Base #{num(value.block)}　{kstTimestamp(new Date(value.at).toISOString())}</small>}
  {value&&'owner' in value&&<Suspense fallback={<progress/>}><Wallet182 key={value.owner+value.block} account={value}/></Suspense>}
 </div>
}
