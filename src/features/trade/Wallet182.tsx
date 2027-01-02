import {Source183} from '../../components/Sources183'
import {useEffect,useRef,useState} from 'react'
import {L,num} from '../os/common'
import {kstTimestamp} from '../../app/dates'
import {time181} from '../live/base181'
import type {Account181} from './proof181'
import {history182,holds182,known182,token182,type History182,type Flow182} from './wallet182'
import './wallet182.css'

const moment=(block:number)=>kstTimestamp(new Date(time181(block)).toISOString())!.slice(5)
function flowLabel(f:Flow182){
 return {mint:L('발행','Mint','発行'),in:L('받음','Received','受取'),out:L('보냄','Sent','送付'),spin:L('스핀 투입','Spin','スピン'),burn:L('소각','Burn','焼却'),return:L('스핀 계정에서 받음','From spin account','スピン口座から受取')}[f]
}
export default function Wallet182({account}:{account:Account181}){
 const [data,show]=useState<History182>(),[job,run]=useState(''),[error,fail]=useState('')
 const [token,input]=useState(''),[held,set]=useState<boolean>()
 const [tab,filter]=useState('all'),[limit,more]=useState(10)
 const ref=useRef<AbortController|null>(null)
 useEffect(()=>()=>{ref.current?.abort();ref.current=null},[])
 async function load(which:'page'|'token'){
  if(ref.current)return
  const ctl=ref.current=new AbortController()
  const timer=setTimeout(()=>ctl.abort(),23000)
  run(which);fail('')
  try{
   if(which==='page'){
    const next=await history182(account,data,ctl.signal)
    if(!ctl.signal.aborted&&ref.current===ctl)show(next)
   }else{
    set(undefined)
    const match=await holds182(account,token,ctl.signal)
    if(!ctl.signal.aborted&&ref.current===ctl)set(match)
   }
  }catch{if(ref.current===ctl)fail(which)}
  finally{clearTimeout(timer);if(ref.current===ctl){if(ctl.signal.aborted)fail(which);ref.current=null;run('')}}
 }
 const bag=data&&known182(data)
 const remaining=new Set(bag)
 const rows=data?.events.filter(e=>tab==='all'||(tab==='held'?e.incoming&&remaining.delete(e.token):tab==='in'?e.incoming:!e.incoming))||[]
 const end=data&&data.last-data.first+1>=432000
 const incoming=data?.events.filter(e=>e.incoming).length||0
 const opt=(value:string,label:string)=><button type="button" aria-pressed={tab===value} onClick={()=>{filter(value);more(10)}}>{label}</button>
 return <div className="wallet182">
  <h4>{L('이 주소의 Objekt 이동','Activity at this address','このアドレスの移動履歴')}</h4>
  <p>{L('최근 하루 동안 오간 모든 아티스트의 옵젝을 두 시간씩 볼 수 있어요','All artists over the past day, two hours at a time','確認ブロックから最大24時間前まで2時間ずつ　全アーティスト対象')}</p>
  {data&&<>
   <small>{moment(data.first)} – {moment(data.last)}</small>
   <div className="flow182"><span>+{num(incoming)}　/　−{num(data.events.length-incoming)}</span>
    <b>{L('이전','Before','開始時')} {num(data.before)}　{L('이후','After','終了時')} {num(data.after)}</b></div>
   <p>{L('이때 받아서 지금도 가진 옵젝','Still held from this period','期間内に受け取り現在も所持')}　{num(bag!.size)} / {num(account.total)}</p>
   <div className="tools181">
    {opt('all',L('전체','All','すべて'))}{opt('in',L('들어옴','In','入庫'))}{opt('out',L('나감','Out','出庫'))}{opt('held',L('보유 중','Still held','所持中'))}
   </div>
   {rows.length?<ol>
    {rows.slice(0,limit).map(e=><li key={e.block+'-'+e.index}>
     <time>{moment(e.block)}</time><span>{flowLabel(e.kind)}</span>
     <button type="button" disabled={!!job} onClick={()=>{input(e.token);set(undefined);fail('')}}>#{e.token}</button>
     <Source183 url={'https://basescan.org/tx/'+e.hash} group="Objekt" label={'#'+e.token+'  '+moment(e.block)}/>
    </li>)}
   </ol>:<p role="status">{L('이 기간에 오간 옵젝이 없어요','No matching transfers','該当する移動履歴なし')}</p>}
   {rows.length>limit&&<button type="button" onClick={()=>more(limit+20)}>{L('목록 더 보기','Show more','もっと見る')}</button>}
  </>}
  {!end&&<button type="button" className="scan182" disabled={!!job} onClick={()=>void load('page')}>
   {job==='page'?L('잔액 대조 중','Checking balances','残高を照合中'):data?L('이전 2시간 추가','Load previous 2 hours','前の2時間を追加'):L('최근 2시간 조회','Check last 2 hours','直近2時間を確認')}
  </button>}
  {error==='page'&&<p role="status">{L('이 구간은 잔액과 전송 기록을 검증하지 못했어요','Could not verify transfers and balances, please retry','履歴と残高を照合できませんでした')}</p>}
  <h4>{L('토큰 보유 확인','Check a token','トークンの所持確認')}</h4>
  <p>{L('카드 앞면의 번호 대신 Base에 적힌 토큰 ID를 넣어 주세요','Enter the token ID from Base to check ownership at this block','カード番号とは異なるトークンIDを使い同じブロックで確認します')}</p>
  <form className="tools181" onSubmit={e=>{e.preventDefault();if(token182(token))void load('token')}}>
   <input disabled={!!job} inputMode="numeric" maxLength={18} autoComplete="off" value={token} placeholder="Token ID" aria-label="Objekt Token ID" onChange={e=>{input(e.target.value.trim());set(undefined);fail('')}}/>
   <button disabled={!!job||!token182(token)}>{job==='token'?L('확인 중','Checking','確認中'):L('보유 확인','Check owner','所持確認')}</button>
  </form>
  {token&&!token182(token)&&<p>{L('토큰 ID는 1~18자리 양의 정수예요','Enter a positive integer of up to 18 digits','18桁以内の正の整数を入力')}</p>}
  {held!==undefined&&<p role="status">#{token}　{held?L('이 주소에서 보유 중','Held by this address','このアドレスが所持'):L('다른 주소에서 보유 중','Held by another address','他のアドレスが所持')}</p>}
  {error==='token'&&<p role="status">{L('토큰 ID를 확인하거나 잠시 후 다시 시도해 주세요','Check the token ID or retry later','IDを確認するか後で再試行してください')}</p>}
 </div>
}
