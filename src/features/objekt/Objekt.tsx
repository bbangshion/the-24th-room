import {useSectionRail210} from '../../components/useSectionRail210'
import {Linked185,link185,current185,useActive185,ready185} from './linked185'
import type {Snapshot184} from './Cosmo183'
import {kstTimestamp} from '../../app/dates'
import './filters183.css'
import {Arrivals,useEditionSet} from './Arrivals'
import CardTools from '../records/CardTools'
import {neutral,matchesCard,draftKey} from '../records/collection'
import {L,storageWarning} from '../os/common'
import {useTextIndex} from '../../data/useTextIndex'
import SectionArt from '../../components/SectionArt'
import {registerCopy as addCaptions} from '../../i18n/locale'
import { optionsForMembers, recordText } from '../../i18n/records'
import '../live/liveCopy'
import { t } from '../../i18n/locale'
import { ChevronsUpDown } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useDeferredValue, useMemo, useState } from 'react'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { useWav } from '../../app/wavState'
import { ObjektCard, ObjektModal } from './ObjektCards'
import { Empty, Eyebrow, FeedNote, Heading, Pagination, Select, TextSearch, formatted, usePagination } from '../../components/ui'
import { useFeed } from '../../data/DataSyncService'
import { OrientationControl } from '../hologram/HolographicObjektCard'
import type { MemberId, Objekt as Item } from '../../data/model'
import { searchText,recordIndex,sortedOptions } from '../../data/search'

import '../trade/ledger181.css'
import {Selection210,useSelection210} from './Selection210'
import './collection210.css'
const Prices185=lazy(()=>import('./Prices185'))
const Desk185=lazy(()=>import('./Desk185'))
const Cosmo183=lazy(()=>import('./Cosmo183'))
const Planner182=lazy(()=>import('./Planner182'))
const Progress181=lazy(()=>import('./Progress181'))
const Drops181=lazy(()=>import('./Drops181'))
const Check181=lazy(()=>import('../trade/Check181'))
const ObjektLiveTracker=lazy(()=>import('../live/ObjektLiveTracker'))
const views=[['catalog','도감'],['owned','내 소장'],['binder','바인더'],['wish','위시리스트'],['worldcup','Objekt 월드컵'],['live','발행 민팅']] as const
function MultiPick({label,values,onChange,options}: {label:string;values:string[];onChange:(values:string[])=>void;options:readonly (readonly [string,string])[]}) {
  return <details className="multi-filter"><summary>{label}{values.length?` (${values.length})`:''}</summary>
    <div className="multi-panel"><button type="button" onClick={()=>onChange([])} className="text-link">{t('전체 선택 보기')}</button>
      <div className="multi-options" role="group" aria-label={label}>{options.map(([id,name])=><label key={id}>
        <input type="checkbox" checked={values.includes(id)} onChange={e=>onChange(e.target.checked?[...values,id]:values.filter(value=>value!==id))}/>{name}</label>)}</div>
    </div>
  </details>
}
const serialOrder=new Intl.Collator('en',{numeric:true})
import {restored,useReturn} from '../desktop/session'
type WalletProps={snapshot?:Snapshot184;publish:(next?:Snapshot184)=>void}
function Catalogue({mode,param,snapshot,publish}:{mode:string;param:URLSearchParams}&WalletProps) {
  const prev=restored<{q?:string;filters?:typeof neutral;season?:string[];member?:string[];classes?:string[];sort?:string;onlyNew?:boolean;onlyCovers?:boolean;page?:number}>('catalog',{})
  const [filters,refine]=useState(prev.filters||neutral)
  const [manual,showManual]=useState(false)
  const [wallet,showWallet]=useState(param.get('wallet')==='1')
  const [opened,activate]=useState(wallet)
  const [prices,quote]=useState(false)
  const active=useActive185()
  const [goal,plan]=useState(false)
  const [drops,showDrops]=useState(false)
  const [stats,showStats]=useState(false),[address,showAddress]=useState(false)
  const controls=useRef<HTMLDetailsElement>(null)
  const [selecting,enable]=useState(false)
  const [picked,pick]=useState<string[]>([])
  const [warning,warn]=useState('')
  const [attempt,retry]=useState(0)
  const feed=useFeed('archive')
  const wav=useWav()
  const [q,setQ]=useState(prev.q??param.get('q')??'')
  const [season,setSeason]=useState<string[]>(prev.season||param.get('season')?.split(',') || [])
  const [classes,setClasses]=useState<string[]>(prev.classes||[])
  const [member,setMember]=useState<string[]>(prev.member||param.get('member')?.split(',') || [])
  const [sort,setSort]=useState(prev.sort||'newest')
  const [focus,setFocus]=useState<Item|null>(null)
  const search=useDeferredValue(q)
  const objekts=feed.value.objekts
  const [onlyNew,limitToNew]=useState(!!prev.onlyNew)
  const selection=useSelection210(objekts,wav.favorites)
  const [onlyCovers,showCovers]=useState(!!prev.onlyCovers)
  const covers=mode==='catalog'&&onlyCovers&&selection.all.length>0
  const edition=useEditionSet(objekts,mode==='catalog'&&feed.status!=='fallback')
  const recentKeys=covers?selection.keys:onlyNew?edition?.keys:undefined
  const requested=useRef(param.get('edition'))
  useEffect(()=>{
    if(!requested.current)return
    const card=objekts.find(x=>x.id===requested.current)
    if(card){requested.current=null;setFocus(card)}
  },[objekts])
  const result=mode!=='wish'?snapshot:undefined
  const live=!!result&&!manual
  const missing=live&&ready185(result)&&(filters.stock==='missing'||filters.stock==='want')
  const shelf=useMemo(()=>{
    const cards=new Map<string,{ids:string[];numbers:string[];date:number}>()
    const owned:Record<string,string>={},copies:Record<string,number>={}
    let total=0
    if(result)for(const {item,tokens} of result.bag.cards){
      const rows=tokens.map(id=>result.copies.get(id))
      cards.set(item.id,{ids:tokens,numbers:rows.flatMap(row=>row?.serial?[String(row.serial)]:[]),
       date:rows.reduce((m,row)=>Math.max(m,row?.received||0),0)})
      owned[item.id]='wallet';copies[item.id]=tokens.length;total+=tokens.length
    }
    return {cards,owned,copies,total}
  },[result])
  const waiting=live&&result&&!shelf.total&&(result.verified<result.view.account.total||!!result.bag.unmatched.length)
  const query=searchText(search)
  const keys=useTextIndex(objekts,!!query,recordIndex)
  const pending=!!query&&!keys
  const seasons=useMemo(()=>sortedOptions(objekts.map(row=>row.season)),[objekts])
  const kinds=useMemo(()=>sortedOptions(objekts.map(row=>row.klass)),[objekts])
  const owned=useMemo(()=>objekts.reduce((n,row)=>n+Number(!!wav.owned[row.id]),0),[objekts,wav.owned])
  const percent=objekts.length?owned/objekts.length*100:0
  const rows=useMemo(()=>{
    if(pending)return []
    const tokens=query.split(' ').filter(Boolean)
    const data=live?{...wav,owned:shelf.owned,copies:shelf.copies}:wav
    const displayed=objekts.filter((row,i)=>{
      const verified=live?shelf.cards.get(row.id):undefined
      if(live?!verified&&!missing:mode!=='catalog'&&!(mode==='owned'?wav.owned:wav.wish)[row.id])return false
      if(!live&&recentKeys&&!recentKeys.has(row.id)||!matchesCard(row,filters,data))return false
      if(season.length&&!season.includes(row.season)||classes.length&&!classes.includes(row.klass)||
        member.length&&!member.some(id=>row.members.includes(id as MemberId)))return false
      return tokens.every(word=>keys![i].includes(word)||!!verified&&[...verified.ids,...verified.numbers].some(n=>n.includes(word)))
    })
    if(live&&!missing&&sort!=='serial')displayed.sort((a,b)=>(sort==='oldest'?1:-1)*(shelf.cards.get(a.id)!.date-shelf.cards.get(b.id)!.date))
    else if(sort==='serial') displayed.sort((a,b)=>serialOrder.compare(a.serial,b.serial) || a.id.localeCompare(b.id))
    else if(sort==='oldest') displayed.sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.date?-1:b.date?1:0)
    return displayed
  },[objekts,recentKeys,keys,mode,live,shelf,filters,wav.owned,wav.wish,wav.copies,pending,query,season,classes,member,sort])
  const page=usePagination(rows,[q,mode,live?result?.view.account.block:'manual',onlyNew,covers,...Object.values(filters),season.join(),classes.join(),member.join(),sort].join('|'),20,live?1:prev.page)
  useReturn('catalog',{q,filters,season,member,classes,sort,onlyNew,onlyCovers,page:page.page},!live&&!pending&&feed.status!=='fallback'&&!!rows.length&&(!onlyNew||!!edition))
  const give=picked.filter(k=>wav.owned[k]),want=picked.filter(k=>!wav.owned[k])
  function viewList(){
    showManual(false);setQ('');setSeason([]);setClasses([]);setMember([]);refine(neutral);limitToNew(false);showCovers(false)
    requestAnimationFrame(()=>document.getElementById('verified184')?.scrollIntoView({block:'start'}))
  }
  useEffect(()=>{if(!result)showManual(false)},[result])
  function transfer(){
   try{
    sessionStorage.setItem(draftKey,JSON.stringify({owned:give,wish:want}))
    location.hash=href('my','trade',{draft:'catalog'})
   }catch{warn(storageWarning())}
  }
  return <section className="catalog17">
    {mode==='catalog'&&!live&&<Selection210 preview={selection.preview} cards={selection.all} active={covers} open={setFocus} toggle={()=>{
      setQ('');setSeason([]);setClasses([]);setMember([]);refine(neutral);limitToNew(false);showCovers(!covers)
      if(window.innerWidth<1080)requestAnimationFrame(()=>document.getElementById('verified184')?.scrollIntoView({block:'start'}))
    }}/>}
    <div className="controls17">
    <div className="collection-progress"><div className="progress-block"><label htmlFor="owned-progress">{(result?L('직접 등록한 소장률','Manual progress','手動登録の収集率'):t('내 소장률'))+ ' '}<strong>{percent.toLocaleString('ko-KR',{maximumFractionDigits:2})}%</strong></label><progress id="owned-progress" value={owned} max={Math.max(1,objekts.length)}/></div><span>{formatted(owned)} / {formatted(objekts.length)}{t('점')}{feed.status==='fallback'?' '+t(' · 기본 도감'):''}</span></div>
    {mode!=='wish'&&<details className="cosmo183" open={wallet} onToggle={e=>{showWallet(e.currentTarget.open);if(e.currentTarget.open)activate(true)}}>
      <summary>{L('COSMO 닉네임으로 옵젝 보기','My Objekts by nickname','ニックネームで所持Objektを見る')}</summary>
      {opened&&<Suspense fallback={<progress/>}><Cosmo183 items={objekts} open={setFocus} initial={result} publish={publish} viewList={viewList}/></Suspense>}
    </details>}
    {active&&<Linked185/>}
    <details className="priceFinder185 foldPrice185" onToggle={e=>quote(e.currentTarget.open)}>
      <summary>{L('관심 카드와 판매 등록가','Watchlist and asking prices','登録カードと出品価格')}</summary>
      {prices&&<Suspense fallback={<progress/>}><Prices185 items={objekts}/></Suspense>}
    </details>
    {(mode==='catalog'||mode==='owned'&&active)&&<details className="fold181" ref={controls} onToggle={e=>showStats(e.currentTarget.open)}>
     <summary>{L('멤버와 시즌, 클래스별 수집률','Progress by member, season & class','メンバー・シーズン・クラス別の収集率')}</summary>
     {stats&&<Suspense fallback={<progress/>}><Progress181 items={objekts} partial={feed.status==='fallback'} apply={(axis,key,stock)=>{
       setQ('');setSeason(axis==='season'?[key]:[]);setClasses(axis==='klass'?[key]:[]);setMember(axis==='member'?[key]:[])
       refine({...neutral,stock});limitToNew(false)
       const node=controls.current
       if(node){node.open=false;node.querySelector('summary')?.focus({preventScroll:true});node.scrollIntoView({block:'center'})}
     }}/></Suspense>}
    </details>}
    {mode!=='wish'&&<details className="fold181" onToggle={e=>showAddress(e.currentTarget.open)}>
     <summary>{L('Base 잔액과 보낸 기록','Balances and transfers on Base','Base 残高と転送の確認')}</summary>
     {address&&<Suspense fallback={<progress/>}><Check181/></Suspense>}
    </details>}
    {mode==='owned'&&<details className="fold181" onToggle={e=>showDrops(e.currentTarget.open)}>
      <summary>{L('월별 COMO 예상 달력','Monthly COMO estimate','月別COMO予測カレンダー')}</summary>
      {drops&&<Suspense fallback={<progress/>}><Drops181 items={objekts}/></Suspense>}
    </details>}
    {mode!=='wish'&&<details className="fold181" onToggle={e=>plan(e.currentTarget.open)}>
      <summary>{L('세트 완성 도우미','Complete a set','セット完成ガイド')}</summary>
      {goal&&(feed.status==='fallback'?<FeedNote fallback/>:<Suspense fallback={<progress/>}><Planner182 items={objekts} open={setFocus}/></Suspense>)}
    </details>}
    {result&&<div className="source184" role="group" aria-label={L('목록 선택','Collection view','一覧を選択')}>
      <button type="button" aria-pressed={live} onClick={viewList}>{L('내 지갑','Wallet','ウォレット')} {waiting?'':formatted(shelf.total)}</button>
      <button type="button" aria-pressed={!live} onClick={()=>{link185();showManual(true)}}>{mode==='owned'?L('직접 등록','Manual','手動登録'):L('전체 도감','Catalog','全図鑑')}</button>
    </div>}
    {!live&&edition&&<Arrivals set={edition} active={onlyNew} toggle={()=>{showCovers(false);limitToNew(!onlyNew)}}/>}
    <div className="filters objekt-filter"><TextSearch label={t('Objekt 검색')} value={q} onChange={setQ} placeholder={live?L('멤버, 카드 번호, 시리얼, Token ID','Member, card, serial or token ID','メンバー、番号、シリアル、トークンID'):t('시즌, 멤버, 카드 번호')}/>
      <MultiPick label={t('시즌')} values={season} onChange={setSeason} options={seasons}/><MultiPick label={t('클래스')} values={classes} onChange={setClasses} options={kinds}/>
      <MultiPick label={t('멤버')} values={member} onChange={setMember} options={optionsForMembers()}/><Select label={t('정렬')} value={sort} onChange={setSort} choices={[["newest",t('최신순')],["oldest",t('오래된 순')],["serial",t('카드 번호순')]]}/>
      <button type="button" className="button outline" onClick={()=>{setQ('');setSeason([]);setClasses([]);setMember([]);setSort('newest');limitToNew(false);showCovers(false);refine(neutral)}}>{t('필터 초기화')}</button><button type="button" className="button outline" onClick={()=>retry(n=>n+1)}>{t('사진 다시 불러오기')}</button><OrientationControl/></div>
    <CardTools mode={mode} cards={objekts} filter={filters} set={refine}/>
    {!live&&<div className="recTools catalogPick"><button aria-pressed={selecting} onClick={()=>enable(!selecting)}>{L('교환표에 담기','Select for trade','交換表に選択')}{!!picked.length&&' '+picked.length}</button>
    {selecting&&<><span>{L('보유','Have','所持')} {give.length}/24　{L('구함','Want','希望')} {want.length}/24</span>
    <button onClick={()=>pick([])}>{L('선택 해제','Clear picks','選択解除')}</button>
    <button onClick={transfer} disabled={!picked.length||give.length>24||want.length>24}>{L('교환표로 이동','Open trade sheet','交換表へ')}</button>
    <p>{L('없는 카드는 교환표의 구함에만 담고 위시는 그대로 둬요','Missing picks enter the trade draft only Your wishlist stays unchanged','未所持カードは交換表のみ。希望一覧は変わりません')}</p>{warning&&<p role="alert">{warning}</p>}</>}</div>}
    </div><div className="cards17" id="verified184">
    {live&&result&&<header className="held184">
      <div><small>{L('내 지갑','My wallet','ウォレット')}</small><h2>{result.name}</h2>
       <time>{kstTimestamp(new Date(result.view.account.at).toISOString())}</time>
      </div>
      {waiting?<div><small>{L('지갑 전체','All Objekts','所持合計')}</small>
       <strong>{formatted(result.view.account.total)}{L('장',' copies','枚')}</strong>
       <span>{L('보유 확인','Verified','確認済み')} {formatted(result.verified)} / {formatted(result.view.account.total)}</span>
      </div>:<div><small>tripleS</small><strong>{formatted(shelf.total)}{L('장',' copies','枚')}</strong>
       <span>{formatted(shelf.cards.size)}{L('종',' editions','種')}</span>
      </div>}
      {result.source==='file'&&<p>{L('카드 정보는 불러온 목록에서 가져왔고 보유 여부는 Base에서 확인했어요','Details come from your file. Ownership was checked on Base.','カード情報は読込ファイル、所持情報はBaseで確認しています')}</p>}
      {!waiting&&(result.verified<result.view.account.total||result.bag.unmatched.length>0)&&<p>{L('보유와 사진을 확인한 카드부터 보여요','Showing verified matches so far','確認できたカードから表示します')}</p>}
    </header>}
    {live&&result&&<Suspense fallback={null}><Desk185 key={result.view.account.owner+'-'+result.view.account.block} snap={result} open={setFocus} items={objekts}/></Suspense>}
    <FeedNote fallback={feed.status==='fallback'}/>{pending?<p role="status" className="result-count">{t('기록을 불러오는 중')}</p>:<>{!waiting&&<p className="result-count" aria-live="polite">{covers&&<span className="coverLabel210">{L('표지 모음','Cover selection','表紙一覧')}</span>}{formatted(rows.length)}{t('점')}</p>}
    {rows.length?<div className="objekt-grid" key={attempt} ref={page.section}>{page.rows.map(item=><ObjektCard key={item.id} item={item} readOnly={live} open={()=>setFocus(item)} choice={live?
      <div className="copy184">
       <b>{L('보유','Owned','所持')} × {shelf.cards.get(item.id)!.ids.length}</b>
       <span>{shelf.cards.get(item.id)!.numbers.map(n=>'#'+n).join(', ')}</span>
       <small>{shelf.cards.get(item.id)!.ids.map(n=>'ID\u00a0'+n).join(', ')}</small>
      </div>:selecting?<button className="recButton pickCard" aria-pressed={picked.includes(item.id)} disabled={!picked.includes(item.id)&&(wav.owned[item.id]?give:want).length>=24} onClick={()=>pick(list=>list.includes(item.id)?list.filter(k=>k!==item.id):[...list,item.id])}>{picked.includes(item.id)?'✓ ':'＋ '}{wav.owned[item.id]?L('보유','Have','所持'):L('구함','Want','希望')}</button>:null}/>)}</div>:
      <Empty action={!live&&mode!=='catalog'?<a className="text-link" href={href('objekt','catalog')}>{t('도감 열기')}</a>:undefined}>{waiting?L('보유 정보와 도감이 일치하는 카드부터 여기에 보여요','Cards appear here as ownership and editions are matched','所持と図鑑の一致を確認できたカードからここに表示します'):live&&!shelf.total?L('아직 도감과 연결된 tripleS 카드가 없어요','No matching tripleS editions yet','一致したtripleSカードはまだありません'):mode==='catalog'?t('검색 조건에 맞는 카드가 없어요'):mode==='owned'?t('조건에 맞는 소장 카드가 없어요'):t('조건에 맞는 위시 카드가 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/></>}
    </div>{focus&&<ObjektModal item={focus} readOnly={live} onClose={()=>setFocus(null)}/>}
  </section>
}
const Binder=lazy(()=>import('./Binder'))
const WorldCup=lazy(()=>import('./WorldCup'))
export default function Objekt({route}:{route:IntranetRoute}) {
  const [snapshot,publish]=useState<Snapshot184|undefined>(current185)
  useEffect(()=>{
    const forget=(e:StorageEvent)=>{if(!e.key||e.key==='wav.device.objekt.alias.183')publish(undefined)}
    window.addEventListener('storage',forget)
    return ()=>window.removeEventListener('storage',forget)
  },[])
  const view=views.some(([id])=>route.part===id)?route.part!:'catalog'
  useSectionRail210(view)
  return <div className="wrap page objekt-page"><Heading art={<SectionArt kind="objekt"/>} tag="COLLECTOR'S EDITION" title="Objekt Universe" description={t('한 장씩 모은 오브젝트, 내 바인더에 꽂아두세요')}/>
    <nav className="tabs route-tabs" aria-label={t('Objekt 메뉴')}>{views.map(([id,name])=><a key={id} aria-current={view===id?'page':undefined} href={href('objekt',id)}>{id==='live'?L('발행 민팅','Minting','発行状況'):t(name)}</a>)}<a href="#/home/collection">{L('소장 앨범','Collection','コレクション')}</a></nav>
    <div className="feature-body" key={view+route.query.toString()}>{view==='binder'?<Suspense fallback={<progress/>}><Binder/></Suspense>:view==='worldcup'?<Suspense fallback={<p>Objekt …</p>}><WorldCup top={route.query.get("top")}/></Suspense>:view==='live'?
      <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><ObjektLiveTracker/></Suspense>:
      <Catalogue mode={view} param={route.query} snapshot={snapshot} publish={publish}/>}</div>
  </div>
}

addCaptions({
 '사진 다시 불러오기':['Reload photos','写真を再読み込み'],
  '바인더':['Binder','バインダー'],
  "한 장씩 모은 오브젝트, 내 바인더에 꽂아두세요": [
    "Keep the Objekts you collect in your own binder",
    "集めたObjektを自分のバインダーに入れておこう", "한 장씩 모은 오브젝트를 내 바인더에 꽂아보세요"
  ]
})
