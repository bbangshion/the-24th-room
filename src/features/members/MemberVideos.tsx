import { wording } from '../../i18n/wording.js'
import {Faces} from '../../components/Cast'
import {useWav} from '../../app/wavState'
import {L} from '../os/common'
import {secretBase} from '../../data/secretBase'
import { useEffect,useState,useMemo,useDeferredValue } from 'react'
import { useFeed,asset,DataSyncService } from '../../data/DataSyncService'
import { fromFeed } from '../../data/feedValidation'
import type { Member,MemberId,Video } from '../../data/model'
import { VideoCard,VideoModal } from '../../components/Cards'
import { Empty,FeedNote,formatted,Pagination,Select,TextSearch,TextLink,usePagination } from '../../components/ui'
import { recordIndex,searchText,sortedOptions } from '../../data/search'
import { t,registerCopy } from '../../i18n/locale'
import { href } from '../../app/routes'
import { CameraFilter,matchesSource,videoSearchKey } from '../media/CameraFilter'

registerCopy({
  '멤버별 직캠 전체 보기':['Browse all members’ fancams','全メンバーのチッケムを見る'],
  '직캠 {0}개':['{0} fancams','チッケム {0}本'],
  '다른 직캠 찾기':['Find more on YouTube','YouTubeで他の映像を探す'],
  '상세 필터':['More filters','詳細フィルター'],
  '동영상 목록을 불러오는 중':['Loading videos','動画を読み込んでいます'],
})
const cache=new Map<MemberId,{rows:Video[],at:number}>()
const belongs=(v:Video,id:MemberId)=>v.members.includes(id)||v.tagged?.includes(id)
type Props={member:Member;fan:boolean}
function List({member,rows,fan,fallback=false}:Props&{rows:Video[];fallback?:boolean}) {
  const [kind,setKind]=useState(fan?'fancam':'all'),[era,setEra]=useState('all'),[year,setYear]=useState('all')
  const [origin,setOrigin]=useState(fan?'fan':'all'),[q,setQ]=useState('')
  const [references,setReferences]=useState(false)
  const [selected,setSelected]=useState<Video|null>(null)
  const query=searchText(useDeferredValue(q))
  const base=useMemo(()=>rows.filter(v=>v.members.includes(member.id)||references&&v.tagged?.includes(member.id)),[member.id,rows,references])
  const indexed=useMemo(()=>base.map(v=>({v,key:videoSearchKey(v,recordIndex(v))})),[base])
  const cams=useMemo(()=>base.filter(v=>v.kind==='fancam'),[base])
  const added=useMemo(()=>cams.filter(v=>v.focusBatch==='19.3'&&!v.unavailable),[cams])
  const label193=L('이번에 추가한 직캠','Newly added fancams','今回追加したチッケム')
  const fits=(v:Video,id:string)=>id==='batch193'?v.focusBatch==='19.3'&&!v.unavailable:id==='official'?v.official:id==='external'?v.kind==='official'&&!v.official:id==='secret'?secretBase(v):v.kind===id
  const choices=[
    ['all',t('전체')],...(added.length?[['batch193',label193]]:[]),['signal','SIGNAL'],['secret','SecretBase'],['stage',t('무대')],['fancam',t('직캠')],['official',t('공식 콘텐츠')],['fan',t('팬 콘텐츠')],['external',L('외부 개인 채널','Other channels','外部・個人チャンネル')],
  ].map(([id,label])=>[id,label+' '+formatted(id==='all'?base.length:base.filter(v=>fits(v,id)).length)] as const)
  const matching=useMemo(()=>{
    const words=query.split(' ').filter(Boolean)
    return indexed.filter(({v,key})=>(kind==='all'||fits(v,kind))&&(era==='all'||v.era===era)&&
      (year==='all'||v.date?.startsWith(year))&&words.every(w=>key.includes(w))).map(x=>x.v)
  },[indexed,query,kind,era,year])
  const items=useMemo(()=>kind==='fancam'?matching.filter(v=>matchesSource(v,origin)):matching,[matching,kind,origin])
  const {watched}=useWav()
  const picks=useMemo(()=>{
    const seen=(v:Video)=>[v.id,...v.alternateIds||[]].some(id=>watched[id])
    const history=base.filter(seen)
    const genres=new Map<string,number>()
    for(const x of history)genres.set(x.kind,(genres.get(x.kind)||0)+1)
    return {personal:!!history.length,rows:items.filter(v=>!v.unavailable&&!seen(v)).sort((a,b)=>(genres.get(b.kind)||0)-(genres.get(a.kind)||0)||(b.date||'').localeCompare(a.date||'')).slice(0,3)}
  },[base,items,watched])
  const pages=usePagination(items,[member.id,era,year,kind,origin,query,references].join('|'),15)
  const change=(next:string)=>{setKind(next);setOrigin('all');setYear('all');setEra('all')}
  const reset=()=>{change('all');setQ('');setReferences(false)}
  const yt='https://www.youtube.com/results?search_query='+encodeURIComponent('tripleS '+member.ko+' '+member.en+' 직캠')
  return <>
    {picks.rows.length>0&&<details className="focus-more rec121"><summary>{picks.personal?L('시청 기록 기반 추천','Based on viewing history','視聴履歴から'):L('처음 보는 최신 영상','Latest unseen videos','最新の未視聴動画')}</summary>{picks.rows.map(x=><button key={x.id} className="minor-date" onClick={()=>setSelected(x)}>{x.date}　<Faces members={x.members}/> ▶ {wording(x.title)}</button>)}</details>}
    <div className="focus-lead">
      <button type="button" aria-pressed={kind==='fancam'} className="button outline" onClick={()=>{change(kind==='fancam'?'all':'fancam');setQ('')}}>{t('직캠 {0}개',formatted(cams.length))}</button>
      <TextLink href={href('media','fancam',origin==='fan'?{source:'fan'}:undefined)}>{t('멤버별 직캠 전체 보기')}</TextLink>
      <TextLink href={yt} external>{t('다른 직캠 찾기')}</TextLink>
    </div>
    {kind==='fancam'&&<CameraFilter items={matching} value={origin} change={setOrigin}/>}
    <div className="filters focus-query">
      {!!added.length&&<button className="button outline focus193" type="button" aria-pressed={kind==='batch193'}
        onClick={()=>{change(kind==='batch193'?'all':'batch193');setQ('')}}>
        {kind==='batch193'?'✓ ':''}{label193} {formatted(added.length)}
      </button>}
      <TextSearch label={t('영상 검색')} value={q} onChange={setQ} placeholder={t('제목, 활동기, 채널')}/>
    </div>
    <details key={kind==='fancam'?'cam':'other'} className="focus-more" open={kind!=='fancam'}>
      <summary>{t('상세 필터')}{year!=='all'?' '+year:''}{era!=='all'?' '+era:''}</summary>
      <div className="filters">
      <Select label={t('영상 분류')} value={kind} onChange={change} choices={choices}/>
      <Select label={t('연도')} value={year} onChange={setYear} choices={[['all',t('전체')],...sortedOptions(base.map(item=>item.date?.slice(0,4)),'desc')]}/>
      <Select label={t('활동기')} value={era} onChange={setEra} choices={[['all',t('전체')],...sortedOptions(base.map(item=>item.era))]}/>
      {member.feature&&<label className="check-field"><input type="checkbox" checked={references} onChange={event=>setReferences(event.target.checked)}/>{t('기존 아카이브의 출연 미확인 자료 포함')}</label>}
    </div></details>
    <FeedNote fallback={fallback}/><div className="portrait-line"><p className="result-count" aria-live="polite">{formatted(items.length)}{t('개')}</p>
    {(kind!=='all'||q||era!=='all'||references||year!=='all')&&<button type="button" className="text-link" onClick={reset}>{t('필터 초기화')}</button>}</div>
    <div className="media-grid" ref={pages.section}>{pages.rows.map(video=><VideoCard pinned={[member.id]} video={video} key={video.id} open={()=>setSelected(video)}/>)}</div>
    {!items.length&&<Empty>{t('해당 조건에 맞는 영상이 없어요')}</Empty>}<Pagination page={pages.page} size={pages.size} total={items.length} change={pages.move}/>
    {selected&&<VideoModal video={selected} onClose={()=>setSelected(null)}/>}
  </>
}
function FullList(props:Props){
  const feed=useFeed('videos')
  const rows=useMemo(()=>feed.value.items.filter(v=>belongs(v,props.member.id)),[props.member.id,feed.value])
  return <List {...props} rows={rows} fallback={feed.status==='fallback'}/>
}
export default function MemberVideos(props:Props){
  const id=props.member.id
  const [state,set]=useState<{id:MemberId;rows:Video[]|null}>()
  useEffect(()=>{
    const live=DataSyncService.videos.get()
    if(live.status==='live'){
      set({id,rows:live.value.items.filter(v=>belongs(v,id))})
      return
    }
    const entry=cache.get(id)
    if(entry){
      set({id,rows:entry.rows})
      if(Date.now()-entry.at<300000)return
    }
    let keep=true
    const control=new AbortController()
    const timeout=window.setTimeout(()=>control.abort(),8500)
    void fetch(asset('data/member-videos/'+id+'.json'),{signal:control.signal,cache:'no-cache'}).then(async r=>{
      if(!r.ok||Number(r.headers.get('content-length'))>800000)throw Error('Shard unavailable')
      const payload=await r.json()
      const rows=fromFeed('videos',payload).items
      if(payload.member!==id||rows.some(v=>!belongs(v,id))||!rows.some(v=>v.members.includes(id))||new Set(rows.map(v=>v.id)).size!==rows.length)throw Error('Shard mismatch')
      if(!keep)return
      cache.delete(id)
      cache.set(id,{rows,at:Date.now()})
      if(cache.size>4){const first=cache.keys().next().value;if(first)cache.delete(first)}
      set({id,rows})
    }).catch(()=>{if(keep&&!entry)set({id,rows:null})}).finally(()=>window.clearTimeout(timeout))
    return ()=>{keep=false;control.abort();window.clearTimeout(timeout)}
  },[id])
  if(state?.id!==id)return <p role="status">{t('동영상 목록을 불러오는 중')}</p>
  return state.rows?<List {...props} rows={state.rows}/>:<FullList {...props}/>
}
