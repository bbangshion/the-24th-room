import BackupDiff from '../records/BackupDiff'
import {useEffect,useState,useRef,useMemo} from 'react'
import {service as api} from './cloud'
import {useWav,validateBackup,restoreWav,exportWav} from '../../app/wavState'
import {useFeed} from '../../data/DataSyncService'
import {useToday,kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {nameFor} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {MemberSelect,L,num,link,normalize} from './common'

import {Board,Compare,TradeCode} from './Club'
type Match={nick:string;send:string[];receive:string[]}
type Result={member:MemberId;total:number;day:string;mine:boolean}
function Account({user}:{user:string}){
 const [copy,load]=useState<{revision:number;touched:string;payload:unknown}|null>()
 const [info,set]=useState(''),[busy,wait]=useState(false)
 const verified=useMemo(()=>{try{return copy?validateBackup(JSON.stringify(copy.payload)):undefined}catch{return undefined}},[copy])
 const [stale,requireRead]=useState(false)
 async function run(action='read'){
   if(!api||busy)return
   wait(true);set('')
   try{
    if(action!=='read'&&(await api.auth.getSession()).data.session?.user.id!==user){requireRead(true);throw Error()}
    if(action==='send'){
     if(!confirm(L('이 기기의 MY WAV로 계정의 저장본을 갱신할까요?','Replace the account snapshot with this device’s MY WAV?','この端末のMY WAVでアカウントの保存内容を更新しますか？')))return
     const {error}=await api.rpc('wav9_save',{snapshot:JSON.parse(exportWav()),expected:copy?.revision??0})
     if(error){requireRead(true);throw error}
    }
    if(action==='merge'&&copy){
     const result=await api.from('wav9_cloud').select('revision').eq('owner',user).maybeSingle()
     if(result.error||result.data?.revision!==copy.revision||!verified){requireRead(true);throw Error()}
     if((await api.auth.getSession()).data.session?.user.id!==user)throw Error()
     restoreWav(verified,'merge')
     set(L('이 기기에 병합했어요','Merged on this device','この端末に統合しました'))
     return
    }
    if(action==='delete'&&copy){
     if(!confirm(L('계정에 저장된 백업을 삭제할까요?','Delete your cloud backup?','クラウド保存分を削除しますか？')))return
     const {data,error}=await api.from('wav9_cloud').delete().eq('owner',user).eq('revision',copy.revision).select('owner')
     if(error||!data?.length)throw Error()
    }
    const {data,error}=await api.from('wav9_cloud').select('revision,touched,payload').eq('owner',user).maybeSingle()
    if(error){requireRead(true);throw error}
    load(data);requireRead(false)
    if(action==='send')set(L('올리기 완료','Uploaded','送信しました'))
   }catch{set(L('서버 설정이나 저장 버전을 확인하고 다시 읽어 주세요','Check setup and refresh the latest revision.','設定と保存バージョンを確認し再読込してください'))}
   finally{wait(false)}
 }
 useEffect(()=>{void run()},[user])
 return <article className="osPanel"><h2>MY WAV</h2><p>{L('최애, 소장, 위시, 시청 기록, 보관함, 도장, 티켓, 활동기와 테마를 직접 동기화할 수 있어요. 메모와 자막, 저장한 방송, 재생 위치, 전시 초안은 이 기기에만 남아요.','Manual sync includes MY WAV preferences, collections, viewing history, stamps, tickets and eras. Notes, subtitles, saved shows, playback positions and drafts stay local.','推し・所持・希望・視聴・保存・スタンプ・チケット・活動記録・テーマを手動で同期。メモ、字幕、保存した放送、再生位置、展示下書きは端末のみ')}</p>
 <p>{copy?'v'+copy.revision+' '+kstTimestamp(copy.touched):copy===null?L('첫 저장 전','No snapshot','未保存'):'…'}</p>
 {verified&&<BackupDiff other={verified}/>}
 {copy&&!verified&&<p role="alert">{L('백업 형식을 확인하지 못했어요.','Unrecognized backup.','バックアップ形式を確認できません。')}</p>}
 {stale&&<p role="alert">{L('저장본을 다시 읽고 변경 내역을 확인해 주세요.','Refresh the backup and review changes.','バックアップを再読込してください。')}</p>}
 <div className="osActions">{[['read',L('다시 읽기','Refresh','再読込')],['merge',L('기기에 병합','Merge to device','端末に統合')],['send',L('계정에 올리기','Upload','アップロード')],['delete',L('저장본 삭제','Delete backup','保存分を削除')]].map(([k,v])=><button className="osBtn" key={k} onClick={()=>run(k)} disabled={busy||(k!=='read'&&(stale||!!copy&&!verified))||(k==='send'?copy===undefined:k!=='read'&&!copy)}>{v}</button>)}</div><p role="status">{info}</p></article>
}
function Poll({member,user}:{member:MemberId;user:string}){
 const [choice,choose]=useState(member),[rows,set]=useState<Result[]>([]),[fail,error]=useState(false)
 const day=useToday(),seq=useRef(0),writing=useRef(false)
 async function refresh(v?:MemberId){
  if(!api||writing.current)return
  const id=++seq.current
  writing.current=!!v
  try{
   const r=await api.rpc('wav9_poll',{choice:v??null})
   if(id!==seq.current)return
   error(!!r.error)
   if(!r.error)set(r.data??[])
  }catch{error(true)}finally{writing.current=false}
 }
 useEffect(()=>{
  set([]);void refresh()
  const id=setInterval(()=>{if(!document.hidden)void refresh()},30000)
  return ()=>clearInterval(id)
 },[day,user])
 const prompt=[L('오늘 다시 보고 싶은 직캠은 누구 거야?','Whose fancam would you replay today?','今日見返したいファンカムは？'),L('오늘 같이 산책하고 싶은 멤버는?','Who would you walk with today?','今日一緒に散歩したいのは？'),L('오늘의 추천 SIGNAL 주인공은?','Whose SIGNAL do you recommend?','今日おすすめのSIGNALの主役は？')][Math.floor(Date.parse(day)/86400000)%3]
 return <article className="osPanel"><div className="osTiny">{day} KST</div><h2>{prompt}</h2><p>{L('매일 1표 자정까지 변경 가능','One vote per day, editable until midnight KST','毎日1票、午前0時まで変更可能')}</p>
 <div className="osActions"><MemberSelect id={choice} onChange={choose}/>{user&&<button className="osBtn" onClick={()=>refresh(choice)}>{L('투표','Vote','投票')}</button>}<a className="osBtn" href={link('channel',{member:choice})}>▶ {nameFor(choice)} TV</a>
 <a className="osBtn" href={href('lab','daily')}>{L('오늘의 도전','Daily challenge','今日のチャレンジ')}</a></div>
 {api&&<p role="status">{fail?L('집계 연결 실패','Poll unavailable','集計に接続できません'):L('오늘의 투표','Today’s votes','本日の投票')+' '+num(rows.reduce((s,r)=>s+Number(r.total),0))}</p>}
 {rows.filter(r=>r.day===day).map((r,i)=><a key={r.member} className="osLine" href={link('desk',{member:r.member})}><span>#{rows.findIndex(x=>x.total===r.total)+1}　{r.mine?'✓ ':''}</span>{nameFor(r.member)}<b>{r.total}</b></a>)}</article>
}
function Offers({user}:{user:string}){
 const wav=useWav(),cards=useFeed('archive').value.objekts
 const [expiry,expires]=useState(0)
 const [loading,hold]=useState(true),inFlight=useRef(false)
 const [nick,set]=useState(''),[offer,give]=useState<string[]>([]),[want,wish]=useState<string[]>([])
 const [text,search]=useState(''),[matches,show]=useState<Match[]>([]),[state,say]=useState('')
 const titles=useMemo(()=>new Map(cards.map(x=>[x.id,x.title])),[cards])
 const term=normalize(text)
 const matchesInCatalog=useMemo(()=>{
   const out:string[]=[]
   if(term)for(const [k,v] of titles){if(normalize(v).includes(term))out.push(k);if(out.length>=100)break}
   return out
 },[titles,term])
 const print=(ids:string[])=>ids.map(id=>titles.get(id)??id).join(' ')
 async function run(action:string){
   if(!api||inFlight.current)return
   inFlight.current=true;hold(true);show([])
   say('…')
   try{
    if(action==='post'){
     const r=await api.rpc('wav9_offer',{nick,offered:offer,wanted:want})
     if(r.error)throw Error()
    }else if(action==='delete'){
     const r=await api.from('wav9_trade').delete().eq('owner',user)
     if(r.error)throw Error()
     expires(0);show([]);give([]);wish([]);say(L('등록 해제','Removed','登録解除'));return
    }
    {
     const r=await api.from('wav9_trade').select('give,want,handle,touched').eq('owner',user).maybeSingle()
     if(r.error)throw Error()
     expires(r.data?.touched?Date.parse(r.data.touched)+7*86400000:0)
     if(r.data){give(r.data.give);wish(r.data.want);set(r.data.handle)}else{give([]);wish([]);set('')}
    }
    const r=await api.rpc('wav9_matches')
    if(r.error)throw Error()
    show([...(r.data??[])].sort((a:Match,b:Match)=>Math.min(b.send.length,b.receive.length)-Math.min(a.send.length,a.receive.length)));say(L('교환 후보','Matches','交換候補')+' '+r.data.length)
   }catch{say(L('등록 상태와 서버 설정을 확인해 주세요','Check your offer and server setup.','登録内容とサーバー設定を確認してください'))}
   finally{hold(false);inFlight.current=false}
 }
 useEffect(()=>{void run('read')},[user])
 return <article className="osPanel"><p>{L('등록하면 7일간 서로 일치한 카드와 닉네임이 상대에게 표시돼요. 외부 계정의 실제 소유 여부는 검증하지 않아요','For seven days, matches see your handle and matching cards. External ownership is unverified.','登録後7日間、一致する相手にニックネームと該当カードを公開します。外部の所持状況は未確認です')}</p>
 {!!expiry&&<p>{expiry>Date.now()?L('교환 후보 공개 종료','Listing expires','掲載期限'):L('만료됨 · 갱신 가능','Expired · renew to list','期限切れ・更新可能')}　{kstTimestamp(new Date(expiry).toISOString())}</p>}
 <fieldset style={{minWidth:0}} disabled={loading}><div className="osActions"><input placeholder="COSMO ID / handle" value={nick} onChange={e=>set(e.target.value)} maxLength={32}/><input placeholder={L('전체 도감 검색','Search catalog','図鑑検索')} type="search" value={text} onChange={e=>search(e.target.value)}/></div>
 <div className="osDuo">{(['owned','wish'] as const).map((key,i)=>{
  const selected=i?want:offer,change=i?wish:give
  const options=[...new Set([...selected,...Object.keys(wav[key]),...matchesInCatalog])].filter(x=>selected.includes(x)||!term||normalize(titles.get(x)??x).includes(term)).slice(0,100)
  return <div key={key}><div className="osTiny">{i?'WANT':'HAVE'}</div><h2>{i?L('받을 카드','Receive','欲しい'):L('줄 카드','Offer','譲る')} {selected.length}/24</h2>
    <div className="osList">{!options.length&&<a href={href('objekt','catalog')}>{L('도감에서 카드 추가','Add from catalogue','図鑑から追加')}</a>}
    {options.map(x=><button className="osLine" key={x} aria-pressed={selected.includes(x)} disabled={(i?offer:want).includes(x)||(!selected.includes(x)&&selected.length>=24)} onClick={()=>{show([]);say('');change(selected.includes(x)?selected.filter(v=>v!==x):[...selected,x])}}>{selected.includes(x)?'✓ ':''}{titles.get(x)??x}</button>)}</div></div>
 })}</div><TradeCode give={offer} want={want}/><div className="osActions">
 <button className="osBtn" disabled={!/^[A-Za-z0-9_.-]{2,32}$/.test(nick)||!offer.length||!want.length} onClick={()=>run('post')}>{L('등록 갱신','Publish or update','登録・更新')}</button>
 <button className="osBtn" onClick={()=>run('read')}>{L('등록본 조회','Check listing','登録照会')}</button>
 <button className="osBtn" onClick={()=>run('delete')}>{L('등록 해제','Unlist','登録解除')}</button></div>
 </fieldset><p role="status">{state}</p>{matches.map((m,i)=><div className="osLine" key={i}><b>{m.nick}</b><span>HAVE {print(m.send)}<br/>WANT {print(m.receive)}<br/>
 <button className="osBtn" onClick={async()=>{try{
 await navigator.clipboard.writeText(['@'+m.nick,'HAVE '+print(m.send),'WANT '+print(m.receive)].join('\n'))
 say(L('제안 복사 완료','Copied','コピーしました'))
 }catch{say(L('직접 선택해 복사해 주세요','Select and copy manually','手動でコピーしてください'))}}}>{L('교환 제안 복사','Copy proposal','交換案をコピー')}</button></span></div>)}</article>
}
export default function Connect({mode,member}:{mode:string;member:MemberId}){
 const [busy,lock]=useState(false)
 const [remaining,wait]=useState(0)
 useEffect(()=>{
  if(!remaining)return
  const timer=setTimeout(()=>wait(Math.max(0,remaining-1)),1000)
  return ()=>clearTimeout(timer)
 },[remaining])
 const [user,uid]=useState(''),[mail,email]=useState(''),[code,token]=useState(''),[message,say]=useState('')
 useEffect(()=>{if(!api)return
   const {data}=api.auth.onAuthStateChange((_,session)=>uid(session?.user.id??''))
   return ()=>data.subscription.unsubscribe()
 },[])
 async function auth(action:string){
  if(!api||busy||(action==='send'&&remaining))return
  lock(true)
  say('…')
  try{
   const res=action==='out'?await api.auth.signOut({scope:'local'}):action==='verify'?await api.auth.verifyOtp({email:mail.trim(),token:code.trim(),type:'email'}):await api.auth.signInWithOtp({email:mail.trim()})
   if(res.error)throw Error()
   if(action==='send')wait(60)
   token('');say(action==='send'?L('메일로 받은 코드를 입력하세요','Enter the code from your email.','メールのコードを入力してください'):'')
  }catch{say(action==='send'?L('메일을 보내지 못했어요. 주소를 확인하고 잠시 후 다시 시도하세요','Could not send email. Check the address and try again later.','メールを送信できません。アドレスを確認し、後で再試行してください'):L('인증번호와 유효 시간을 확인해 주세요','Check the code and its expiry.','認証コードと有効時間をご確認ください'))}
  finally{lock(false)}
 }
 return <>
 {mode==='trade'&&<Compare/>}
 {mode==='trade'&&<div className="osActions"><a className="osBtn" href={href('my','trade')}>{L('링크로 교환 비교','Match by link','リンクで比較')}</a><a href={href('objekt','owned')}>{L('소장함','Collection','コレクション')}</a></div>}
 {mode==='daily'&&<Poll key={user} user={user} member={member}/>}
 {!api?<article className="osPanel"><h2>{L('계정 서비스 연결 전','Account service not configured','アカウントサービス未設定')}</h2>
 <p>{L('관리자가 Supabase 설정을 완료하면 로그인, 동기화, 투표와 온라인 매칭이 열려요','Sign-in, sync, voting and online matching require Supabase setup.','Supabaseの設定後にログイン・同期・投票・オンライン交換が利用できます')}</p>
 <a className="osBtn" href={href('my')}>MY WAV</a></article>:user?<>
 {mode==='daily'&&<Board key={user} member={member}/>}
 {mode==='account'&&<Account key={user} user={user}/>}{mode==='trade'&&<Offers key={user} user={user}/>}
 <p>{L("로그아웃해도 이 기기의 MY WAV 기록은 남아요.","Local MY WAV data remains after sign-out.","ログアウト後も端末の記録は残ります。")}</p><button className="osBtn" onClick={()=>auth('out')}>{L('로그아웃','Sign out','ログアウト')}</button></>:<article className="osPanel">
 <h2>{L('이메일로 로그인 가입','Sign in or join by email','メールで登録・ログイン')}</h2>
 <div className="osActions"><input type="email" disabled={busy} aria-label={L('이메일','Email','メール')} autoComplete="email" placeholder="Email" value={mail} onChange={e=>{email(e.target.value);token('')}}/>
 <button className="osBtn" disabled={busy||remaining>0||!/^\S+@[^\s@]+\.[^\s@]+$/.test(mail.trim())} onClick={()=>auth('send')}>{remaining?remaining+' s':L('인증번호 받기','Send code','コードを送信')}</button></div>
 <div className="osActions"><input disabled={busy} aria-label="OTP" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>token(e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="OTP"/>
 <button className="osBtn" disabled={busy||!mail.trim()||code.length<6} onClick={()=>auth('verify')}>{L('로그인','Sign in','ログイン')}</button></div></article>}
 <p role="status">{message}</p></>
}
