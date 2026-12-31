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
function Catalogue({mode,param}:{mode:string;param:URLSearchParams}) {
  const prev=restored<{q?:string;filters?:typeof neutral;season?:string[];member?:string[];classes?:string[];sort?:string;onlyNew?:boolean;page?:number}>('catalog',{})
  const [filters,refine]=useState(prev.filters||neutral)
  const [wallet,showWallet]=useState(param.get('wallet')==='1')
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
  const edition=useEditionSet(objekts,mode==='catalog'&&feed.status!=='fallback')
  const recentKeys=onlyNew?edition?.keys:undefined
  const requested=useRef(param.get('edition'))
  useEffect(()=>{
    if(!requested.current)return
    const card=objekts.find(x=>x.id===requested.current)
    if(card){requested.current=null;setFocus(card)}
  },[objekts])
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
    const displayed=objekts.filter((row,i)=>(!recentKeys||recentKeys.has(row.id))&&matchesCard(row,filters,wav)&&(mode==='catalog'||!!(mode==='owned'?wav.owned:wav.wish)[row.id])&&
      (!season.length||season.includes(row.season))&&(!classes.length||classes.includes(row.klass))&&
      (!member.length||member.some(id=>row.members.includes(id as MemberId)))&&tokens.every(word=>keys![i].includes(word)))
    if(sort==='serial') displayed.sort((a,b)=>serialOrder.compare(a.serial,b.serial) || a.id.localeCompare(b.id))
    if(sort==='oldest') displayed.sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.date?-1:b.date?1:0)
    return displayed
  },[objekts,recentKeys,keys,mode,filters,wav.owned,wav.wish,wav.copies,pending,query,season,classes,member,sort])
  const page=usePagination(rows,[q,mode,onlyNew,...Object.values(filters),season.join(),classes.join(),member.join(),sort].join('|'),20,prev.page)
  useReturn('catalog',{q,filters,season,member,classes,sort,onlyNew,page:page.page},!pending&&feed.status!=='fallback'&&!!rows.length&&(!onlyNew||!!edition))
  const give=picked.filter(k=>wav.owned[k]),want=picked.filter(k=>!wav.owned[k])
  function transfer(){
   try{
    sessionStorage.setItem(draftKey,JSON.stringify({owned:give,wish:want}))
    location.hash=href('my','trade',{draft:'catalog'})
   }catch{warn(storageWarning())}
  }
  return <section className="catalog17"><div className="controls17">
    <div className="collection-progress"><div className="progress-block"><label htmlFor="owned-progress">{t('내 소장률')+ ' '}<strong>{percent.toLocaleString('ko-KR',{maximumFractionDigits:2})}%</strong></label><progress id="owned-progress" value={owned} max={Math.max(1,objekts.length)}/></div><span>{formatted(owned)} / {formatted(objekts.length)}{t('점')}{feed.status==='fallback'?' '+t(' · 기본 도감'):''}</span></div>
    {mode!=='wish'&&<details className="cosmo183" open={wallet} onToggle={e=>showWallet(e.currentTarget.open)}>
      <summary>{L('닉네임으로 내 옵젝 보기','My Objekts by nickname','ニックネームで所持Objektを見る')}</summary>
      {wallet&&<Suspense fallback={<progress/>}><Cosmo183 items={objekts} open={setFocus}/></Suspense>}
    </details>}
    {mode==='catalog'&&<details className="fold181" ref={controls} onToggle={e=>showStats(e.currentTarget.open)}>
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
    {edition&&<Arrivals set={edition} active={onlyNew} toggle={()=>limitToNew(!onlyNew)}/>}
    <div className="filters objekt-filter"><TextSearch label={t('Objekt 검색')} value={q} onChange={setQ} placeholder={t('시즌, 멤버, 카드 번호')}/>
      <MultiPick label={t('시즌')} values={season} onChange={setSeason} options={seasons}/><MultiPick label={t('클래스')} values={classes} onChange={setClasses} options={kinds}/>
      <MultiPick label={t('멤버')} values={member} onChange={setMember} options={optionsForMembers()}/><Select label={t('정렬')} value={sort} onChange={setSort} choices={[["newest",t('최신순')],["oldest",t('오래된 순')],["serial",t('카드 번호순')]]}/>
      <button type="button" className="button outline" onClick={()=>{setQ('');setSeason([]);setClasses([]);setMember([]);setSort('newest');limitToNew(false);refine(neutral)}}>{t('필터 초기화')}</button><button type="button" className="button outline" onClick={()=>retry(n=>n+1)}>{t('사진 다시 불러오기')}</button><OrientationControl/></div>
    <CardTools mode={mode} cards={objekts} filter={filters} set={refine}/>
    <div className="recTools catalogPick"><button aria-pressed={selecting} onClick={()=>enable(!selecting)}>{L('교환표에 담기','Select for trade','交換表に選択')}{!!picked.length&&' '+picked.length}</button>
    {selecting&&<><span>{L('보유','Have','所持')} {give.length}/24　{L('구함','Want','希望')} {want.length}/24</span>
    <button onClick={()=>pick([])}>{L('선택 해제','Clear picks','選択解除')}</button>
    <button onClick={transfer} disabled={!picked.length||give.length>24||want.length>24}>{L('교환표로 이동','Open trade sheet','交換表へ')}</button>
    <p>{L('없는 카드는 교환표의 구함에만 담고 위시는 그대로 둬요','Missing picks enter the trade draft only Your wishlist stays unchanged','未所持カードは交換表のみ。希望一覧は変わりません')}</p>{warning&&<p role="alert">{warning}</p>}</>}</div>
    </div><div className="cards17"><FeedNote fallback={feed.status==='fallback'}/>{pending?<p role="status" className="result-count">{t('기록을 불러오는 중')}</p>:<><p className="result-count" aria-live="polite">{formatted(rows.length)}{t('점')}</p>
    {rows.length?<div className="objekt-grid" key={attempt} ref={page.section}>{page.rows.map(item=><ObjektCard key={item.id} item={item} open={()=>setFocus(item)} choice={selecting?<button className="recButton pickCard" aria-pressed={picked.includes(item.id)} disabled={!picked.includes(item.id)&&(wav.owned[item.id]?give:want).length>=24} onClick={()=>pick(list=>list.includes(item.id)?list.filter(k=>k!==item.id):[...list,item.id])}>{picked.includes(item.id)?'✓ ':'＋ '}{wav.owned[item.id]?L('보유','Have','所持'):L('구함','Want','希望')}</button>:null}/>)}</div>:
      <Empty action={mode!=='catalog'?<a className="text-link" href={href('objekt','catalog')}>{t('도감 열기')}</a>:undefined}>{mode==='catalog'?t('검색 조건에 맞는 카드가 없어요'):mode==='owned'?t('조건에 맞는 소장 카드가 없어요'):t('조건에 맞는 위시 카드가 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/></>}
    </div>{focus&&<ObjektModal item={focus} onClose={()=>setFocus(null)}/>}
  </section>
}
const Binder=lazy(()=>import('./Binder'))
const WorldCup=lazy(()=>import('./WorldCup'))
export default function Objekt({route}:{route:IntranetRoute}) {
  const view=views.some(([id])=>route.part===id)?route.part!:'catalog'
  return <div className="wrap page objekt-page"><Heading art={<SectionArt kind="objekt"/>} tag="COLLECTOR'S EDITION" title="Objekt Universe" description={t('한 장씩 모은 오브젝트, 내 바인더에 꽂아두세요')}/>
    <nav className="tabs route-tabs" aria-label={t('Objekt 메뉴')}>{views.map(([id,name])=><a key={id} aria-current={view===id?'page':undefined} href={href('objekt',id)}>{t(name)}</a>)}<a href="#/home/collection">{L('소장 앨범','Collection','コレクション')}</a></nav>
    <div className="feature-body" key={view+route.query.toString()}>{view==='binder'?<Suspense fallback={<progress/>}><Binder/></Suspense>:view==='worldcup'?<Suspense fallback={<p>Objekt …</p>}><WorldCup top={route.query.get("top")}/></Suspense>:view==='live'?
      <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><ObjektLiveTracker/></Suspense>:
      <Catalogue mode={view} param={route.query}/>}</div>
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
