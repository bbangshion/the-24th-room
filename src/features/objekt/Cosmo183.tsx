import {useEffect,useMemo,useRef,useState} from 'react'
import {Source183} from '../../components/Sources183'
import {LazyImage} from '../../components/ui'
import {recordText} from '../../i18n/records'
import type {Objekt} from '../../data/model'
import {kstTimestamp} from '../../app/dates'
import {useWav} from '../../app/wavState'
import {L,num,storageWarning} from '../os/common'
import {validOwner} from '../trade/proof181'
import {token182} from '../trade/wallet182'
import {time181,objektAddress} from '../live/base181'
import {useLiveArchive} from '../live/useLiveArchive'
import {balance183,labels183,match183,name183,nick183,profiles183,saved183,scan183,token183,tokens183,type Alias183,type CardNames183,type View183} from './account183'
import {clean185,lookup185,nickname185,recent185,type Profile185} from './collector185'
import {origin185} from './origin185'
import {link185} from './linked185'
import {useLocal} from '../os/common'
import './identity185.css'
import {candidates184,confirm184,maxFile184,page184,public184,type Copy184} from './holdings184'
import './cosmo183.css'

function load(){
 try{return profiles183(JSON.parse(localStorage.getItem(saved183)||'[]'))}catch{return []}
}
const short=(s:string)=>s.slice(0,6)+'…'+s.slice(-4)
const stamp=(at:number)=>kstTimestamp(new Date(at).toISOString())
export type Snapshot184={profile?:Profile185;bag:ReturnType<typeof match183>;verified:number;name:string;view:View183;copies:Map<string,Copy184>;names:CardNames183;source:'file'|'index'|'history'}
type Props={items:Objekt[];open:(item:Objekt)=>void;initial?:Snapshot184;publish:(snap?:Snapshot184)=>void;viewList:()=>void}
export default function Cosmo183({items,open,initial,publish,viewList}:Props){
 const [aliases,setAliases]=useState(load)
 const [profile,identify]=useState<Profile185|undefined>(initial?.profile)
 const [query,search]=useState(initial?.profile?.nickname||'')
 const [history,remember,lost]=useLocal<unknown>('recent.cosmo.185',[])
 const recent=recent185(history)
 const [name,type]=useState(initial?.profile?'':initial?.name||''),[address,input]=useState(''),[error,fail]=useState(''),[unsaved,warn]=useState(false)
 const [value,show]=useState<View183|undefined>(initial?.view),[pending,wait]=useState(false),[remove,confirm]=useState(false)
 const [token,enter]=useState(''),[raw,paste]=useState('')
 const [copies,details]=useState(()=>initial?.copies??new Map<string,Copy184>())
 const [source,via]=useState<Snapshot184['source']>(initial?.source??'history')
 const [phase,step]=useState<'lookup'|'balance'|'index'|'verify'|'history'>('balance')
 const [progress,advance]=useState([0,0])
 const [names,setNames]=useState<CardNames183>(()=>initial?.names??new Map()),[attempt,retry]=useState(0)
 const [reading,fetching]=useState(false)
 const {value:feed}=useLiveArchive('objekt')
 const origin=feed?.kind==='objekt'&&feed.pulseBase||import.meta.env.VITE_WAV_URL
 const wav=useWav()
 const saved=aliases.find(x=>nick183(x.name)===nick183(name))
 const who=profile?.address||saved?.address||address.trim().toLowerCase()
 const ref=useRef<AbortController|null>(null)
 const ids=useMemo(()=>value?tokens183(value):[],[value])
 const bag=useMemo(()=>match183(items,ids,names),[items,ids,names])
 useEffect(()=>{
  if(value&&value.account.owner===who)publish({view:value,profile,name:profile?.nickname||name,copies,names,source,bag,verified:ids.length})
  else publish(undefined)
 },[value,names,name,profile,copies,source,who,publish,bag,ids.length])
 const list=ids.filter(t=>!names.has(t)).slice(0,12).join(',')
 const batch=useRef('')
 useEffect(()=>{
  if(!origin||!list||pending||batch.current===attempt+':'+list){fetching(false);return}
  const ctl=new AbortController(),stop=setTimeout(()=>ctl.abort(),13500)
  let alive=true
  fetching(true)
  labels183(origin,list.split(','),ctl.signal).then(data=>{
   if(!alive)return
   batch.current=attempt+':'+list
   if(data.size)setNames(prev=>new Map([...prev,...data]))
  }).catch(()=>{}).finally(()=>{clearTimeout(stop);if(alive)fetching(false)})
  return ()=>{alive=false;clearTimeout(stop);ctl.abort()}
 },[origin,list,pending,attempt])
 function clear(keepAddress=false){
  ref.current?.abort();ref.current=null;wait(false);fetching(false);show(undefined);confirm(false)
  identify(undefined);link185();fail('');enter('');if(!keepAddress)input('');paste('');details(new Map());advance([0,0]);via('history');setNames(new Map());batch.current=''
 }
 useEffect(()=>{
  const sync=(e:StorageEvent)=>{if(!e.key||e.key===saved183){clear();setAliases(load());type('');search('')}}
  window.addEventListener('storage',sync)
  return ()=>{ref.current?.abort();ref.current=null;window.removeEventListener('storage',sync)}
 },[])
 function store(list:Alias183[]){
  setAliases(list)
  try{if(!list.length)localStorage.removeItem(saved183);else localStorage.setItem(saved183,JSON.stringify(list));warn(false)}catch{warn(true)}
 }
 async function check(action:'refresh'|'past'|'single'|'file',provided?:Alias183,file?:File,lookup?:string){
  if(ref.current)return
  let owner=provided?.address||who
  let base:unknown=origin
  const remote=!!lookup||(!provided&&!!profile)
  if(lookup){
    clear();type('');search(clean185(lookup))
  }
  const ctl=ref.current=new AbortController()
  const refresh=action==='refresh'||action==='file'
  const timer=setTimeout(()=>ctl.abort(),refresh?135000:42000)
  const good=()=>ref.current===ctl&&!ctl.signal.aborted
  wait(true);fail('');confirm(false);advance([0,0]);step(refresh?'balance':'history')
  let next=refresh?undefined:value
  try{
   if(refresh){
    if(lookup){
     step('lookup')
     try{
      const service=await origin185(ctl.signal,origin)
      base=service
      const found=await lookup185(service,lookup,ctl.signal)
      if(!good())return
      owner=found.address
      identify(found);search(found.nickname)
      remember(recent185(history,found.nickname))
      step('balance')
     }catch(e){
      if(good())fail(e instanceof Error&&['absent','ambiguous','slow'].includes(e.message)?e.message:'lookup')
      return
     }
    }
    if(!validOwner(owner)||(!remote&&!name183(provided?.name||name)))throw Error()
    let imported:Copy184[]|undefined
    if(action==='file'){
     try{
      if((file?.size??raw.length)>maxFile184)throw Error()
      const doc=JSON.parse(file?await file.text():raw.trim())
      imported=page184(doc,owner,true).copies
      if(!imported.length)throw Error()
     }catch{if(good())fail('format');return}
     if(!good())return
     paste('')
    }
    link185();show(undefined);setNames(new Map());details(new Map());enter('');via('history');batch.current=''
    next=await balance183(owner,ctl.signal)
    if(!good())return
    if(!remote&&!provided&&!saved&&aliases.length<8){store([...aliases,{name:name.trim(),address:owner}]);input('')}
    show(next)
    if(!next.account.total)return
    step('index')
    const account=next.account
    let rows=imported
    if(!rows){
     try{
      base=await origin185(ctl.signal,base)
      if(!good())return
      rows=await candidates184(base,owner,ctl.signal)
     }catch{if(!good())return}
    }
    if(!good())return
    if(rows?.length){
      via(imported?'file':'index');step('verify');advance([0,rows.length])
      const result=await confirm184(account,rows,ctl.signal,(checked,done,total)=>{
        if(!good())return
        next={account,checked:checked.map(r=>r.id)}
        details(new Map(checked.map(r=>[r.id,r])))
        setNames(new Map(checked.flatMap(r=>r.slug?[[r.id,r.slug] as const]:[])))
        show(next);advance([done,total])
      })
      if(!good()||result.confirmed.length===account.total)return
      if(imported){fail(result.confirmed.length?'part':'wrong');return}
      fail('part')
    }else fail('index')
   }
   if(!next||next.account.owner!==owner)return
   step('history')
   if(action==='single'){
    const match=await token183(next,token,ctl.signal)
    if(!good())return
    if(!match)fail('other')
    else{show(match);enter('')}
   }else for(let i=0;i<(action==='past'?4:1);i++){
    const current:View183=await scan183(next,ctl.signal)
    if(!good()||current===next)return
    next=current;show(next)
    if(tokens183(next).length===next.account.total){fail('');return}
   }
  }catch{if(ref.current===ctl)fail(action==='single'?'token':next?'part':'balance')}
  finally{
   clearTimeout(timer)
   if(ref.current===ctl){if(ctl.signal.aborted)fail('timeout');ref.current=null;wait(false)}
  }
 }
 const account=value?.account
 const complete=account&&ids.length===account.total
 const count=num(bag.cards.reduce((s,c)=>s+c.tokens.length,0))
 const full=!saved&&aliases.length>=8
 const notes:Record<string,string>={
  absent:L('일치하는 계정이 없어요\nCOSMO 앱에 표시된 닉네임을 확인해 주세요','No exact match. Check your name in COSMO','一致する名前がありません。COSMOのニックネームを確認してください'),
  ambiguous:L('계정을 구분하기 어려워요 공개 주소로 확인해 주세요','This name is ambiguous. Use a public address','同名のため公開アドレスをご利用ください'),
  slow:L('조회가 몰리고 있어요 잠시 후 다시 확인해 주세요','Too many lookups. Please try again later','時間をおいて再試行してください'),
  lookup:L('닉네임 검색이 안 되면 저장한 지갑이나 공개 주소로 확인해 주세요','Search unavailable. Try a saved wallet or a public address','検索できません。保存済みのウォレットか公開アドレスをお試しください'),
  index:L('목록을 연결하지 못해 최근 기록만 확인했어요','Only recent activity was available','最近の履歴だけ確認できました'),
  format:L('공개 목록에서 받은 JSON을 확인해 주세요','Choose the JSON from the public list','公開リストのJSONを確認してください'),
  wrong:L('이 목록에서 현재 지갑의 카드를 찾지 못했어요','No cards from the list were verified in this wallet','このリストに所持中のカードが見つかりません'),
  part:L('일부만 확인됐어요', 'Only the verified portion is shown','確認済みの分だけ表示しています')+' '+L('잠시 후 다시 조회해 주세요','Try loading the rest later','時間をおいて再試行できます'),
  balance:L('지갑을 불러오지 못했어요', 'Unable to read this wallet','残高を読み込めませんでした'),
  timeout:L('응답이 늦어 여기서 멈췄어요','The request timed out','接続がタイムアウトしました'),
  token:L('이 번호는 확인하지 못했어요','Could not check this token','この番号を確認できません'),
  other:L('확인한 시각에는 이 지갑에 없던 카드예요','This wallet did not hold that card at the checked time','確認時点では別のウォレットにあるカードです')
 }
 return <div className="ledger181 wallet183">
  <div className="identity185">
   <form onSubmit={e=>{e.preventDefault();if(nickname185(query)&&!pending)void check('refresh',undefined,undefined,query)}}>
     <label>{L('COSMO 닉네임','COSMO nickname','COSMOのニックネーム')}
      <input type="text" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={query} maxLength={51} placeholder={L('COSMO에서 쓰는 이름','Name in COSMO','COSMOで使う名前')} onChange={e=>search(e.target.value)} disabled={pending}/>
     </label>
     <button type="submit" disabled={!nickname185(query)||pending}>{L('조회','Look up','検索')}</button>
   </form>
   <small>{L('검색한 이름은 이 기기에 최근 6개까지 남아요','This device remembers your last six searches','この端末に履歴を6件まで保存します')}</small>
   {!!recent.length&&<><div className="recents185"><span>{L('최근 검색','Recent searches','最近の検索')}</span>
    <button type="button" onClick={()=>remember([])}>{L('기록 지우기','Clear history','履歴を消去')}</button></div>
    <div className="people185">{recent.map(n=><button key={n} aria-pressed={n===profile?.nickname} onClick={()=>void check('refresh',undefined,undefined,n)}>{n}</button>)}</div></>}
   {lost&&<small role="alert">{storageWarning()}</small>}
  </div>
  {!!aliases.length&&<div className="savedTitle185">{L('저장한 지갑','Saved wallets','保存済みのウォレット')}</div>}
  {!!aliases.length&&<div className="aliases183">{aliases.map(a=>
   <button type="button" key={a.name} aria-pressed={!profile&&saved===a} onClick={()=>{clear();search('');type(a.name);void check('refresh',a)}}>{a.name}</button>)}</div>}
  <details className="direct185">
  <summary>{L('공개 주소로 보기','Use a public address','公開アドレスを使う')}</summary>
  {!saved&&<p>{L('처음에만 닉네임과 공개 지갑 주소를 같이 적어 주세요','Save a nickname and a public wallet address on this device once','最初にニックネームと公開アドレスをこの端末に保存してください')}</p>}
  <form onSubmit={e=>{e.preventDefault();if(!pending&&!profile&&name183(name)&&validOwner(who)&&!full)void check('refresh')}}>
   <label>{L('이 기기에서 쓸 닉네임','Nickname on this device','端末内のニックネーム')}
   <input autoComplete="off" value={name} spellCheck={false} disabled={pending} placeholder={L('닉네임','Nickname','ニックネーム')} maxLength={33} onChange={e=>{clear(!saved);type(e.target.value)}}/></label>
   {saved?<div className="saved183"><span>{short(who)}</span><button type="button" disabled={pending} onClick={()=>{
     if(!remove){confirm(true);return}
     store(aliases.filter(a=>a!==saved));clear();type('')
    }}>{remove?L('삭제 확인','Confirm','削除する'):L('이 기기에서 지우기','Forget on device','登録を解除')}</button>
    {remove&&<button type="button" onClick={()=>confirm(false)}>{L('취소','Cancel','取消')}</button>}</div>:
    <label>{L('COSMO 공개 지갑 주소','COSMO public wallet address','COSMO 公開アドレス')}
     <input autoComplete="off" spellCheck={false} autoCapitalize="none" placeholder="0x…" value={address} disabled={pending} onChange={e=>{input(e.target.value.trim());fail('')}}/></label>}
   {full&&<small>{L('저장한 닉네임 8개 중 하나를 지워 주세요','Remove one of your eight saved names','保存済みの8件から1件削除してください')}</small>}
   {name&&!name183(name)&&<small>{L('닉네임은 글자와 숫자를 써서 32자 안으로 적어 주세요','Use up to 32 letters or numbers','32文字以内の英数字や文字を入力してください')}</small>}
   {!saved&&<small>{L('0x로 시작하는 42자 주소만 입력하세요','Enter only a 42-character address starting with 0x','0xで始まる42文字の公開アドレスだけを入力してください')}</small>}
   <button className="submit183" disabled={pending||!!profile||full||!name183(name)||!validOwner(who)}>
    {pending?L('확인 중','Checking','確認中'):saved?L('내 옵젝 보기','Show my Objekts','所持Objektを見る'):L('주소 저장하고 보기','Save and check','保存して確認')}</button>
  </form>
  <small>{L('지갑에 붙인 별명은 이 기기에만 남아요','Wallet labels stay on this device','ウォレットの別名は端末内だけに保存します')}</small>
  </details>
  <small className="privacy185">{L('COSMO 닉네임과 공개 주소는 Supabase를 거쳐 Objekt Tracker에서 조회하고 보유 여부는 Base PublicNode에서 확인해요','Public search uses Objekt Tracker via Supabase. Base PublicNode checks the wallet address','Supabase経由でObjekt Trackerに名前と公開アドレスを照会し、Base PublicNodeで所持を確認します')}</small>
  {profile&&<div className="profile185">
    {profile.photo&&<img alt="" width="44" height="44" referrerPolicy="no-referrer" src={profile.photo} key={profile.photo} onError={e=>{e.currentTarget.hidden=true}}/>}
    <div><strong>{profile.nickname}</strong><span>{short(profile.address)}</span></div>
    <button type="button" onClick={()=>{clear();type('');search('')}}>{L('닫기','Close','閉じる')}</button>
  </div>}
  {pending&&<div className="walletProgress184" role="status">
    <span>{phase==='lookup'?L('계정을 찾고 있어요','Looking up profile','アカウントを確認中'):phase==='verify'?L('지갑과 대조하고 있어요','Checking ownership','所持を照合中'):phase==='index'?L('전체 목록을 불러오고 있어요','Loading the full list','一覧を取得中'):phase==='balance'?L('지갑을 확인하고 있어요','Checking wallet','残高を確認中'):L('기록을 확인하고 있어요','Reading transfers','履歴を確認中')}</span>
    {phase==='verify'&&progress[1]>0&&<><b>{num(progress[0])} / {num(progress[1])}</b><progress aria-label={L('조회 진행률','Lookup progress','照合の進捗')} value={progress[0]} max={progress[1]}/></>}
  </div>}
  {unsaved&&<p role="alert">{storageWarning()}</p>}
  {pending&&<button type="button" onClick={()=>{ref.current?.abort();ref.current=null;wait(false);fail(value?'part':'')}}>{L('멈추기','Stop','中止')}</button>}
  {error&&<p role="status">{notes[error]}</p>}
  {value&&account&&<>
   <Source183 group="Objekt" label="Objekt Tracker" url="https://objekt.top/"/>
   <Source183 group="Objekt" label="Base" url={'https://basescan.org/token/'+objektAddress}/>
   <Source183 group="Objekt" label={'#'+num(account.block)} url={'https://basescan.org/block/'+account.block}/>
   <div className="info183"><div><span>Objekt</span><strong>{num(account.total)}</strong></div><div><span>tripleS COMO</span><strong>{num(account.como)}</strong></div></div>
   <small>{L('지갑 전체 수량에는 다른 아티스트와 중복 카드도 들어가요','Wallet total includes other artists and duplicate copies','全アーティストと重複分を含む合計です')}</small>
   <time>{stamp(account.at)}</time>
   {account.total>0?<><h4>{L('보유를 확인한 옵젝','Confirmed holdings','所持確認済み')} <span>{ids.length} / {num(account.total)}</span></h4>
   {!!bag.cards.length&&<>
    <div className="walletCounts184">
     <strong>tripleS</strong>
     <b>{L(count+'장',count+' copies',count+'枚')}</b>
     <span>{num(bag.cards.length)}{L('종',' editions','種')}</span>
    </div>
    <button type="button" className="jump184" onClick={viewList}>{L('내 옵젝 목록 보기','See my Objekts','所持一覧を見る')}</button>
   </>}
   {!pending&&(!complete||!!bag.unmatched.length)&&<details className="import184">
    <summary>{L('공개 목록 불러오기','Import a public list','公開リストを読み込む')}</summary>
    <p>{L('공개 목록을 열고 전체 내용을 복사해 아래에 붙여 넣거나 JSON 파일을 선택해 주세요','Copy the whole public list below or choose the downloaded JSON file','公開リストをすべてコピーして貼り付けるか、JSONファイルを選択してください')}</p>
    <a target="_blank" rel="noreferrer" href={public184+who}>{L('공개 목록 열기','Open public list','公開リストを開く')}</a>
    <label>{L('목록 파일','List file','リストファイル')}<input type="file" accept=".json,application/json,text/plain" onChange={e=>{
     const file=e.currentTarget.files?.[0];e.currentTarget.value=''
     if(file)void check('file',undefined,file)
    }}/></label>
    <form onSubmit={e=>{e.preventDefault();void check('file')}}>
     <label>{L('목록 붙여넣기','Paste list','リストを貼り付ける')}<textarea maxLength={maxFile184} value={raw} rows={3} placeholder='{"objekts":[...]}' spellCheck={false} autoComplete="off" onChange={e=>paste(e.target.value)}/></label>
     <button type="submit" disabled={!raw.trim()}>{L('내 지갑과 대조하기','Verify against my wallet','ウォレットで照合')}</button>
    </form>
   </details>}
   {value.data&&<small>{stamp(time181(value.data.first))} {L('이후 기록','onwards','以降の履歴')}</small>}
   {!complete&&(!pending||phase==='history')&&<>
    {!error&&!ids.length&&<p>{L('아직 찾지 못한 카드가 있어요','Some cards are still unlisted','まだ確認できていないカードがあります')}</p>}
    {value.data?.first!==67373256&&<button type="button" disabled={pending} onClick={()=>void check('past')}>{L('이전 기록 더 찾기','Check earlier transfers','以前の履歴を調べる')}</button>}
    <form onSubmit={e=>{e.preventDefault();if(token182(token)&&!pending)void check('single')}}>
     <label>{L('오래전에 모은 카드의 토큰 ID','Token ID of an older card','以前入手したカードのトークンID')}
      <input inputMode="numeric" placeholder="Token ID" disabled={pending} maxLength={18} value={token} onChange={e=>{enter(e.target.value.trim());fail('')}}/></label>
     <button disabled={pending||!token182(token)}>{L('한 장 확인하기','Check a card','1枚を確認')}</button>
    </form>
   </>}
   {!!bag.cards.length&&<div className="shelf183">{bag.cards.slice(0,4).map(({item,tokens})=>
    <button key={item.id} onClick={()=>open(item)}>
     <LazyImage as="span" src={item.image} backup={item.original} label={item.serial} alt=""/>
     <b>{recordText(item.title)}</b>
     <span>{item.klass} {tokens.length>1&&' × '+num(tokens.length)}</span>
     {wav.wish[item.id]&&<span>{L('위시에 담은 카드','On my wishlist','ウィッシュ登録済み')}</span>}
     <small>{tokens.slice(0,3).map(t=>copies.get(t)?.serial?'#'+copies.get(t)!.serial:'ID #'+t).join(', ')}{tokens.length>3?' +'+(tokens.length-3):''}</small>
    </button>)}</div>}

   {!!bag.other&&<p>{L('다른 아티스트','Other artists','他のアーティスト')} {num(bag.other)}</p>}
   {!!bag.unmatched.length&&<><small>{reading?L('도감에서 사진을 찾고 있어요','Matching photos','写真を照合中'):L('사진을 찾지 못한 카드는 토큰 번호로 보여요','Cards without matching photos appear by token number','写真がないカードはトークン番号で表示します')}</small>
    <div className="numbersList183">{bag.unmatched.map(t=><span key={t}>#{t}</span>)}</div>
    {origin&&!!list&&!reading&&<button onClick={()=>retry(attempt+1)}>{L('사진 다시 찾기','Retry photos','写真を再検索')}</button>}</>}
   <small>{L('도감에 직접 적은 수량은 그대로예요','Your manual collection stays unchanged','図鑑に入力した枚数は変わりません')}</small>
   </>:<p>{L('이 지갑에는 아직 옵젝이 없어요','No Objekts in this wallet','このウォレットにObjektはまだありません')}</p>}
  </>}
 </div>
}
