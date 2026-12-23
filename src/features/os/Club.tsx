import {useState,useEffect,useRef,useMemo} from 'react'
import {service as api} from './cloud'
import type {MemberId} from '../../data/model'
import {nameFor} from '../../i18n/records'
import {kstTimestamp} from '../../app/dates'
import {MemberSelect,L,link,CopyLink} from './common'
import {useFeed} from '../../data/DataSyncService'
import {useWav} from '../../app/wavState'
type Post={id:string;posted:string;body:string;hearts:number;liked:boolean;mine:boolean}
export function Board({member}:{member:MemberId}){
 const [room,choose]=useState(member),[popular,sort]=useState(false)
 const [rows,set]=useState<Post[]>([]),[text,edit]=useState(''),[busy,wait]=useState(false),[fail,error]=useState(false)
 const seq=useRef(0)
 async function refresh(op='',target=''){
  if(!api)return
  const id=++seq.current
  wait(true);error(false)
  try{
   if(op){
    const result=op==='write'?await api.rpc('wav93_write',{channel:room,message:text.trim()}):await api.rpc('wav93_action',{target,op})
    if(result.error)throw Error()
    if(op==='write'&&id===seq.current)edit('')
   }
   const r=await api.rpc('wav93_board',{channel:room,popular})
   if(r.error)throw Error()
   if(id===seq.current)set(r.data||[])
  }catch{if(id===seq.current)error(true)}
  finally{if(id===seq.current)wait(false)}
 }
 useEffect(()=>{set([]);edit('');void refresh();return ()=>{seq.current++}},[room,popular])
 return <article className="osPanel"><div className="osTiny">WAV / 24</div>
 <h2>{L('멤버별 게시판','Member board','メンバー掲示板')}</h2>
 <div className="osActions"><MemberSelect id={room} onChange={choose}/>
 <button className="osBtn" aria-pressed={!popular} onClick={()=>sort(false)}>{L('최신','Latest','新着')}</button>
 <button className="osBtn" aria-pressed={popular} onClick={()=>sort(true)}>{L('7일 추천순','7-day leaderboard','週間ランキング')}</button>
 <button className="osBtn" disabled={busy} onClick={()=>refresh()}>↻ {L('새로고침','Refresh','更新')}</button></div>
 <p>{L('로그인한 팬에게 공개돼요. 개인정보는 적지 마세요.','Visible to signed-in fans. Keep personal details private.','ログイン中のファンに公開。個人情報は書かないでください。')}</p>
 <div className="osActions"><input style={{flex:1}} maxLength={280} disabled={busy} value={text} onChange={e=>edit(e.target.value)} placeholder={nameFor(room)+' 280'}/>
 <button className="osBtn" disabled={!text.trim()||busy} onClick={()=>refresh('write')}>{L('등록','Post','投稿')}</button></div>
 {fail?<p role="alert">{L('연결이나 게시판 설정을 확인해 주세요. 글은 20초 간격으로 올릴 수 있어요.','Check setup and allow 20s between posts.','設定と投稿間隔（20秒）をご確認ください。')}</p>:!busy&&!rows.length&&<p>{L('아직 글이 없어요','No posts yet','投稿はまだありません')}</p>}
 {rows.map((p,i)=><div className="osLine" key={p.id}><div><small>{popular?'#'+(i+1)+' ':''}{kstTimestamp(p.posted)}</small><p>{p.body}</p></div>
 {p.mine?<button className="osBtn" disabled={busy} onClick={()=>{if(confirm(L('글을 삭제할까요?','Delete post?','削除しますか？')))void refresh('remove',p.id)}}>♥ {p.hearts} {L('삭제','Delete','削除')}</button>:<button className="osBtn" disabled={busy} aria-pressed={p.liked} onClick={()=>refresh(p.liked?'unlike':'like',p.id)}>{p.liked?'♥':'♡'} {p.hearts}</button>}</div>)}
 </article>
}
export function TradeCode({give,want}:{give:string[];want:string[]}){
 const [src,set]=useState(''),[err,error]=useState(false)
 const raw=give.join(',')+'~'+want.join(',')
 const url=new URL(link('trade',{list:raw}),location.href).href
 useEffect(()=>{set('');error(false)},[url])
 async function make(){
  try{
   const qr=(await import('qrcode-generator')).default(0,'M')
   qr.addData(url);qr.make();set(qr.createDataURL(5,24))
  }catch{error(true)}
 }
 return <div><div className="osActions"><button className="osBtn" disabled={!give.length||!want.length} onClick={make}>HAVE / WANT QR</button></div>
 {src&&<><p>{L('선택한 카드 목록만 링크에 포함돼요.','Only the selected lists are in this link.','選択したカード一覧のみ共有します。')}</p><a href={url}><img style={{width:'min(100%,360px)'}} src={src} alt="HAVE / WANT"/></a><a className="osBtn" download="WAV-trade.gif" href={src}>{L('QR 저장','Save QR','QRを保存')}</a><CopyLink url={url}/></>}
 {err&&<p>{L('카드를 줄여주세요','Choose fewer cards','枚数を減らしてください')}</p>}</div>
}
export function Compare(){
 const raw=new URLSearchParams(location.hash.split('?')[1]).get('list')||''
 const {value}=useFeed('archive'),wav=useWav()
 const map=useMemo(()=>new Map(value.objekts.map(x=>[x.id,x.title])),[value])
 if(!raw)return null
 const lists=raw.split('~').map(x=>x.split(','))
 const valid=lists.length===2&&lists.every(arr=>arr.length<=24&&arr.every(x=>map.has(x)))&&new Set(lists.flat()).size===lists.flat().length
 return <article className="osPanel"><h2>HAVE / WANT</h2>{valid?lists.map((arr,i)=><div key={i}><b>{i?'WANT':'HAVE'} {arr.filter(x=>wav[i?'owned':'wish'][x]).length} ✓</b><p>{arr.map(x=>(wav[i?'owned':'wish'][x]?'✓ ':'')+map.get(x)).join(' / ')}</p></div>):<p>{L('도감 확인 필요','Check catalog','図鑑を確認')}</p>}
 <small>{L('✓ 내 위시 소장과 일치 실제 소유 인증 아님','✓ Matches your lists Ownership unverified','✓ 自分のリストと一致 所有未確認')}</small></article>
}
