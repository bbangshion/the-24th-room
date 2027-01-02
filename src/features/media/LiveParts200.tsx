import {useEffect,useMemo,useRef,useState} from 'react'
import {Search} from 'lucide-react'
import {VideoModal} from '../../components/Cards'
import {asset} from '../../data/DataSyncService'
import {members,releases} from '../../data/catalog'
import {guide201} from './sync201'
import {useLocale} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {L,portrait} from '../os/common'
import {MVCompanion} from './MVCompanion'
import {keyOf,headline,loadList,cover,Poster} from './MusicVideos'
import {duplicateIds204,edition204,type Problem204} from './edition204'
import {EditionWarning204,held204,useEditionCheck204} from './EditionWarning204'
import {stage200,type Stage200} from './partCheck200'
import {creditCounts,distribution} from './mvParts197'
import './liveParts200.css'
import {createPortal} from 'react-dom'
import {idle215,type Report215} from './share215'
import VocalShare215 from './VocalShare215'
import './share215.css'

const cast=[...members].sort((a,b)=>a.id.localeCompare(b.id))
type Filter='all'|Stage200
const keys:Filter[]=['all','reviewed','preview','pending']
const label=(kind:Filter)=>kind==='all'?L('전체','All','すべて'):
  kind==='reviewed'?L('검수 완료','Reviewed','確認済み'):
  kind==='preview'?L('싱크 보정','Timed previews','タイミング補正'):L('준비 중','Pending','準備中')
const wording=(kind:Stage200)=>kind==='reviewed'?
  L('가창 멤버와 시작 및 종료 시각을 확인한 영상이에요','The singers and vocal intervals have been reviewed','歌唱者と歌唱の開始と終了を確認済みです'):
  kind==='preview'?L('참고 자료의 전환 시각을 뮤비에 맞췄어요  실제 가창 시점과 다를 수 있어요',
    'Reference cues are aligned to the video and may differ from the actual vocals','資料の時刻を映像に合わせた推定で実際の歌唱とずれることがあります'):
    L('이 버전은 가창 순서가 확인되지 않아 직접 기록만 가능해요','No confirmed order for this edition yet. Automatic timing is off.',
       'この版の歌唱順は未確認のため自動集計は保留中です')
const conflicts=new Set(['2tda_TCjz8w','vpXtzSpyV_8'])
const reviewPath='data/os/mvReviews200.json'

async function data200(signal:AbortSignal){
  const get=async(path:string)=>{
    const r=await fetch(asset(path),{signal,cache:'no-cache'})
    if(!r.ok)throw Error('Unavailable')
    return r.json()
  }
  const [raw,records,lengths]=await Promise.all([get('data/music-videos.json'),get(reviewPath).catch(()=>null),
    get('data/os/mvLengths199.json').catch(()=>null)])
  const films=loadList(raw),duplicates=duplicateIds204(raw)
  if(!films.length)throw Error('Missing catalogue')
  const online=!!records&&typeof records==='object'&&!Array.isArray(records)
  const entries=films.map(f=>{
    const result=edition204(f,releases,online?records[f.id]:undefined,lengths?.[f.id])
    const issue:Problem204|undefined=duplicates.has(f.id)?'catalogue':result.issue
    const proof=issue?undefined:result.proof
    const stage:Stage200=issue?'pending':stage200(f.id,proof)
    const order=issue?[]:proof?proof.sheet.spans.map(r=>r[2]):guide201(f.id)?.order??[]
    const totals=proof?distribution(proof.cuts,proof.sheet.duration).total:creditCounts(order)
    const ranking=totals.map((n,i)=>({v:n,m:cast[i-1]})).slice(1).filter(x=>x.v).sort((a,b)=>b.v-a.v||a.m.id.localeCompare(b.m.id))
    const text=keyOf([headline(f),f.artist,f.date,f.album,...(f.title.includes('Japanese')?['일본어판','日本語版']:[]),...ranking.flatMap(({m})=>[m.id,m.ko,m.en,m.ja])].join('|'))
    return {f,proof,issue,stage,ranking,count:order.length,text}
  })
  return {online,entries}
}
type Set200=Awaited<ReturnType<typeof data200>>
type Row200=Set200['entries'][number]
function Summary({item}:{item:Row200}){
  const [open,expand]=useState(false)
  const {ranking,count,proof}=item
  if(!count)return null
  return <div className="p200-summary">
    <div className="p200-summary-head">
      <h3>{proof?L('멤버별 가창 시간','Vocal time','歌唱時間'):L('멤버별 파트 횟수','Parts by member','メンバー別回数')}</h3>
      <span>{L('전체','Total','全体')} {count}{L('구간',' parts','区間')}</span>
    </div>
    {ranking.slice(0,open?ranking.length:4).map(({m,v})=><div className="p200-stat" key={m.id}>
      <img width={32} height={32} src={portrait(m.id)} alt=""/>
      <span>{memberName(m).replaceAll('・',' ')}</span>
      <div aria-hidden="true"><i style={{width:100*v/ranking[0].v+'%',backgroundColor:m.color}}/></div>
      <strong>{proof?(v/1000).toFixed(1)+L('초','s','秒'):v+L('회','','回')}</strong>
    </div>)}
    {ranking.length>4&&<button aria-expanded={open} onClick={()=>expand(!open)}>
      {open?L('접기','Show less','閉じる'):L('가창 멤버 전체 보기','All singers','全員表示')+'　'+ranking.length}
    </button>}
    <p>{proof?L('함께 부른 시간은 각각 집계해요','Shared parts count for each singer','共に歌った時間はそれぞれに加算します'):
      L('한 구간을 함께 부르면 각 멤버에게 한 번씩 반영해요','A shared part counts once for each singer','同じ区間は参加者ごとに一回ずつ数えます')}</p>
  </div>
}

function Listening({item,goToList,retry,checking,issue,slot}:{item:Row200;slot:HTMLDivElement|null;goToList:()=>void;retry:()=>void;checking:boolean;issue?:Problem204}){
  const {f,proof}=item
  const stage=issue?'pending':item.stage
  const screen=useRef<HTMLDivElement>(null)
  const [playing,play]=useState(false)
  const [live,report]=useState<Report215>()
  const idle=useMemo(()=>issue||checking?null:{...idle215(f,proof),active:0},[checking,issue,f,proof,playing])
  const close=()=>{play(false);report(undefined)}
  const act=issue?L('뮤비만 보기','Play video only','映像のみ再生'):checking?
    L('판본 확인 중','Checking edition','版を確認中'):stage==='reviewed'?L('분석 시작','Start analysis','分析開始'):stage==='preview'?
    L('보정본 미리보기','Preview timing','タイミングを確認'):L('영상 보며 기록하기','Mark parts manually','見ながら記録')
  return <article className="mv196-focus p200-focus" data-selected={f.id} data-kind={stage}>
    {slot&&idle&&createPortal(<VocalShare215 song={headline(f)} report={playing&&live?live:idle}/>,slot)}
    <div className="p200-meta"><span>{f.artist}</span><span data-status={stage}>{issue?held204():label(stage)}</span></div>
    <div className="p200-title"><h2>{headline(f)}</h2>
      <div className="p200-buttons">
      {slot&&idle&&<button type="button" className="p215-jump" onClick={()=>{slot.focus({preventScroll:true});slot.scrollIntoView({block:'start'})}}>{L('비율표','Shares','比率表')}</button>}
      <button type="button" className="p200-jump" onClick={goToList}>{L('곡 목록','Track list','曲一覧')}</button>
      {playing&&<button type="button" onClick={close}>{L('재생 닫기','Close player','再生終了')}</button>}
      </div>
    </div>
    <div className="mv196-screen" ref={screen}>
      {playing?<VideoModal inline autoPlay preview={stage==='preview'} video={f} onClose={close}/>:
        <button className="mv196-open" type="button" disabled={checking} aria-label={headline(f)+' '+act} onClick={()=>play(true)}>
          {!checking&&!issue&&<Poster film={f}/>}<strong>{act}</strong>
        </button>}
    </div>
    {issue&&<EditionWarning204 issue={issue} retry={playing?undefined:retry}/>}
    {playing&&!checking&&!issue&&<MVCompanion id={f.id} player={screen} desk={f} reviewed={proof} onShare215={report}/>}
    {!playing&&!checking&&!issue&&<p className="p200-note">{wording(stage)}</p>}
    {stage==='preview'&&f.id==='LfS0-022cq8'&&<p className="p200-note">{L('자료마다 시차가 커서 첫 파트에 맞췄어요',
      'The references drift apart so timing follows the first entry','資料の時差が大きいため最初のパートを基準にしました')}</p>}
    {stage==='preview'&&conflicts.has(f.id)&&<p className="p200-note">{L('도입부의 단체 가창 표기가 자료마다 달라요',
       'Sources differ on group vocals in the intro','冒頭の全員パートの表記が資料ごとに異なります')}</p>}
    {!playing&&!checking&&!issue&&<Summary item={item}/>}
  </article>
}

function Collection({data,initial,refresh}:{data:Set200;initial:string|null;refresh:()=>void}){
  const {entries,online}=data
  const [term,search]=useState('')
  const [selected,pick]=useState(initial)
  const [filter,select]=useState<Filter>(()=>entries.some(x=>x.f.id===initial)?'all':entries.some(x=>x.proof)?'reviewed':'all')
  const [slot,setSlot]=useState<HTMLDivElement|null>(null)
  const anchor=useRef<HTMLDivElement>(null)
  const index=useRef<HTMLDivElement>(null)
  const goToList=()=>{
    const list=index.current
    if(!list)return
    list.scrollIntoView({block:'start'})
    list.querySelector('button')?.focus({preventScroll:true})
  }
  const sizes=useMemo(()=>{
    const sums={all:entries.length,reviewed:0,preview:0,pending:0}
    for(const x of entries)sums[x.stage]++
    return sums
  },[entries])
  const query=keyOf(term).replace(/^s([1-9])$/,'s0$1')
  const items=entries.filter(x=>(filter==='all'||x.stage===filter)&&x.text.includes(query))
  const item=items.find(x=>x.f.id===selected)??items.find(x=>x.proof)??items[0]
  const {checking,issue}=useEditionCheck204(item?.f,item?.issue)
  const held=(row:Row200)=>row===item?issue:row.issue
  const choose=(id:string)=>{
    pick(id)
    const el=anchor.current
    if(el&&el.getBoundingClientRect().top<78)el.scrollIntoView({block:'start'})
  }
  const none=filter==='reviewed'&&!sizes.reviewed
  return <section className="mv196 p200" aria-label={L('실시간 파트 분석','Live part analysis','リアルタイムパート分析')}>
    <div className="p200-controls">
      <div role="group" aria-label={L('검수 상태','Review status','確認状況')}>{keys.map(k=>
        <button type="button" data-filter={k} key={k} aria-pressed={filter===k} onClick={()=>select(k)}>
          {label(k)}<span>{k==='reviewed'&&!online?'–':sizes[k]}</span>
        </button>)}</div>
      <label><Search size={16} aria-hidden/><input type="search" value={term} onChange={e=>search(e.target.value)}
        placeholder={L('곡명 또는 멤버 검색','Song or singer','曲名またはメンバーで検索')}
        aria-label={L('곡명 또는 멤버 검색','Song or singer','曲名またはメンバーで検索')}/></label>
    </div>
    {!online&&<div className="p200-offline" role="alert">
      {L('검수 기록을 불러오지 못했어요','Review data unavailable','確認データを取得できません')}
      <button onClick={refresh}>{L('다시 시도','Retry','再試行')}</button>
    </div>}
    {item?<><div className="p200-target" ref={anchor}><Listening slot={slot} key={item.f.id} item={item} goToList={goToList} retry={refresh} checking={checking} issue={issue}/></div>
      <div className="p215-side">
      <div className="mv196-index" ref={index}>
        <div className="p200-list-head"><h3>{L('곡 목록','Track list','曲一覧')}</h3><span>{items.length}</span></div>
        <div className="mv196-rows">
        {items.map(row=><button type="button" key={row.f.id} data-part-film={row.f.id} data-quality={held(row)?'pending':row.stage}
          aria-current={row===item?'true':undefined} onClick={()=>choose(row.f.id)}>
          {held(row)?<span className="edition204-missing" aria-hidden/>:<img src={cover(row.f)} loading="lazy" alt="" width="52" height="52"/>}
          <span><strong>{headline(row.f)}</strong><small>{row.f.artist}</small></span>
          <em data-status={held(row)?'pending':row.stage}>{held(row)?held204():label(row.stage)}</em>
        </button>)}
      </div></div>
      <div ref={setSlot} className="p215-slot" tabIndex={-1}/>
      </div></>:
      <div className="mv196-empty p200-empty" role="status"><h2>{none?online?
        L('검수를 마친 곡이 아직 없어요','No reviewed tracks yet','確認済みの曲はまだありません'):
        L('검수 상태를 확인할 수 없어요','Review status unavailable','確認状況は不明です'):
        L('검색 결과가 없어요','No matches','該当する曲はありません')}</h2>
        {none&&online&&<p>{L('뮤비 전체에서 멤버와 가창 시점, 간주를 확인한 곡만 여기에 표시해요',
          'Only full videos reviewed for singers, timing and breaks appear here.',
          '全編の歌唱者と歌唱時間と間奏を確認した曲のみ表示します')}</p>}
        <button onClick={()=>{search('');select('all')}}>{L('전체 보기','Show all','すべて表示')}</button>
      </div>}
  </section>
}

export default function LiveParts({initial}:{initial:string|null}){
  useLocale()
  const [result,set]=useState<Set200|null>(),[attempt,retry]=useState(0)
  const refresh=()=>{set(undefined);retry(x=>x+1)}
  useEffect(()=>{
    const ctrl=new AbortController()
    const timer=window.setTimeout(()=>ctrl.abort(),11500)
    let active=true
    data200(ctrl.signal).then(data=>{if(active)set(data)}).catch(()=>{if(active)set(null)}).finally(()=>window.clearTimeout(timer))
    return ()=>{active=false;ctrl.abort();window.clearTimeout(timer)}
  },[attempt])
  if(result===null)return <div className="mv196-empty" role="alert">
    {L('영상을 불러올 수 없어요','Could not load videos','動画を取得できません')}
    <button onClick={refresh}>{L('다시 시도','Retry','再試行')}</button>
  </div>
  if(!result)return <progress aria-label={L('분석 목록 준비 중','Loading catalogue','一覧を読み込み中')}/>
  return <Collection data={result} initial={initial} refresh={refresh}/>
}
