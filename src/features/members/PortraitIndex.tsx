import {href} from '../../app/routes'
import {roomVideo192} from '../../data/roomVideo192'
import {L} from '../os/common'
import {Source183} from '../../components/Sources183'
import {parseInstagram,availableInstagramAsset} from '../../data/instagramSchema.mjs'
import {useHistoryFile} from '../instagram/useInstagramHistory'
import {useToday} from '../../app/dates'
import {registerCopy} from '../../i18n/locale'
import { useEffect, useMemo, useState } from 'react'
import { photoGroups, type PhotoGroup } from './photoGroups'
import { asset, DataSyncService, useFeed } from '../../data/DataSyncService'
import { fromFeed } from '../../data/feedValidation'
import { formatted, Pagination, FeedNote, Empty, Select, TextLink, usePagination } from '../../components/ui'
import { PhotoCard, PhotoModal } from '../../components/Cards'
import { memberName } from '../../i18n/records'
import { t } from '../../i18n/locale'
import { sortedOptions } from '../../data/search'
import type { Member, MemberId, Photo } from '../../data/model'
import photography from '../../data/photoSources.json'
import './portraits.css'

registerCopy({
 '공식 X':['Official X','公式X'],
 '공식 포토앨범':['Official albums','公式フォトアルバム'],
 '공식 블로그 사진':['Official blog photos','公式ブログ写真'],
 '날짜 확인됨':['Dated only','日付あり'],
 '기록일 기준 · 날짜 미상은 마지막에 표시':['By record date · Undated last','記録日順・日付不明は最後'],
 '폴라로이드':['Polaroid','ポラロイド'],
 '날짜 범위':['Date range','期間']
})
type Channel='photos'|'x'|'room'
type State = { id:MemberId, photos:Photo[] } | { id:MemberId, failed:true }
const cached = new Map<MemberId, {time:number, rows:Photo[]}>()
function Portraits({member,photos:catalogue,fallback=false,channel}:{member:Member;photos:Photo[];fallback?:boolean;channel:Channel}) {
  const today=useToday()
  const focused=channel!=='photos'
  const room=channel==='room'
  const [dateMode,dates]=useState('all')
  const decode=useMemo(()=>(value:unknown)=>value&&typeof value==='object'&&'member' in value&&value.member===member.id?parseInstagram(value,2400):null,[member.id])
  const social=useHistoryFile(focused?undefined:'data/member-posts/'+member.id+'.json',decode,1800000)
  const combined=useMemo(()=>{
    const rows:Photo[]=[...catalogue]
    const urls=new Set(rows.flatMap(p=>[p.original,p.image].map(x=>x?.split('?')[0])))
    const posts=new Set(rows.map(p=>p.source.split('?')[0].replace(/\/$/,'')))
    for(const post of social?.value?.items??[]){
      if(post.kind==='video'||posts.has(post.permalink.replace(/\/$/,'')))continue
      post.assets.forEach((entry,i)=>{
        if(entry.kind!=='image')return
        const url=availableInstagramAsset(entry.original)||availableInstagramAsset(entry.preview)
        if(!url||urls.has(url.split('?')[0]))return
        urls.add(url.split('?')[0])
        rows.push({id:'ig-'+post.id+'-'+i,kind:'photo',date:post.day,title:'@triplescosmos '+post.day+' '+String(i+1).padStart(2,'0'),source:post.permalink,collection:'instagram',credit:'tripleS Instagram',origin:'instagram-post',members:[member.id],image:url,original:url})
      })
    }
    return rows
  },[catalogue,social,member.id])
  const photos=useMemo(()=>combined.filter(p=>!p.unavailable && (p.image||p.original||p.high)&&
    (p.date?p.date>=member.reveal&&p.date<=today:(!p.year||p.year>=member.reveal.slice(0,4)&&p.year<=today.slice(0,4)))),[combined,member.reveal,today])
  const [group,changeGroup]=useState<PhotoGroup>(room?'cosmoRoom':focused?'officialX':'all')
  const [era,setEra]=useState('all')
  const [year,setYear]=useState('all')
  const [sort,setSort]=useState('newest')
  const [scope,setScope]=useState('all')
  const [selected,setSelected]=useState<Photo|null>(null)
  const filters=useMemo(()=>{
    const groups = new Map<PhotoGroup,number>()
    const ids=new Set<string>()
    const seen=new Set<string>()
    const byId = new Map<string,PhotoGroup[]>()
    for(const p of photos) {
      const tags=photoGroups(p)
      byId.set(p.id,tags)
      const id=p.sameAs||p.id
      ids.add(id)
      for(const key of tags){
        const pair=key+'/'+id
        if(!seen.has(pair))groups.set(key,(groups.get(key)??0)+1)
        seen.add(pair)
      }
    }
    const years=[...new Set(photos.map(p=>p.date?.slice(0,4) || p.year || '').filter(Boolean))].sort().reverse()
    return {byId,groups,years,total:ids.size,eras:sortedOptions(photos.map(p=>p.era))}
  },[photos])
  const items=useMemo(()=>photos.filter(p=>
    (dateMode==='all'||(dateMode==='known'?!!p.date:!p.date)) &&
    (group==='all'||filters.byId.get(p.id)?.includes(group)) &&
    (scope==='all'||p.origin!=='instagram-post'&&(scope==='solo'?p.members.length===1:p.members.length>1)) &&
    (year==='all'||(p.date?.slice(0,4)||p.year||'unknown')===year) &&
    (era==='all'||p.era===era)
  ).sort((a,b)=>{
    if(sort==='portraits'){
      const priority=(photo:Photo)=>photo.members.length!==1 ? 0 :
        photo.collection==='concept' && photo.year==='2026' ? 3 : photo.collection==='concept'||photo.origin==='official-profile'?2:1
      const order=priority(b)-priority(a)
      if(order)return order
    }
    if(!!a.date!==!!b.date)return a.date?-1:1
    const x=a.date||a.year,y=b.date||b.year
    if(!x||!y)return x?-1:y?1:a.title.localeCompare(b.title,'en',{numeric:true})
    const direction=sort==='oldest'?-1:1
    if(x!==y)return direction*y.localeCompare(x)
    const linkedA=a.origin==='official-x'||a.origin==='cosmo-room',linkedB=b.origin==='official-x'||b.origin==='cosmo-room'
    if(linkedA!==linkedB)return linkedA?-1:1
    if(linkedA)return direction*b.source.split('/').pop()!.localeCompare(a.source.split('/').pop()!)||a.id.localeCompare(b.id)
    return a.title.localeCompare(b.title,'en',{numeric:true})
  }),[photos,filters,group,era,year,scope,sort,dateMode])
  const distinct=useMemo(()=>{
    const present=new Set(items.map(p=>p.id))
    return items.filter(p=>!p.sameAs||!present.has(p.sameAs))
  },[items])
  const pages=usePagination(distinct,[member.id,group,era,year,scope,sort,dateMode].join(':'),18)
  const handles:string[] = photography.sources[member.id as keyof typeof photography.sources] ?? []
  const labels:Record<PhotoGroup,string>={all:t('전체'),officialX:t('공식 X'),cosmoRoom:'COSMO Room',press:L('현장 포토','Press photos','現場フォト'),concept:t('프로모션'),editorial:t('화보'),behind:t('비하인드'),stage:t('무대'),social:'SNS',polaroid:t('폴라로이드'),blog:t('공식 블로그 사진'),fan:t('팬 아카이브'),post:t('X 원문'),other:t('기타')}
  const reset=()=>{dates('all');setSort('newest');changeGroup('all');setScope('all');setYear('all');setEra('all')}
  return <section className="member-portraits" aria-label={t('{0} 사진',memberName(member))}>
    {!focused&&member.officialPost&&<p className="feed-note"><TextLink href={member.officialPost} external>LOVE&amp;POP pt.2 AndlessX</TextLink></p>}
    {!focused&&<div className="portrait-sources" role="group" aria-label={t('사진 유형')}>
      {(Object.keys(labels) as PhotoGroup[]).map(key=>{
        const count=key==='all'?filters.total:filters.groups.get(key)
        if(!count||key==='officialX'||key==='cosmoRoom')return null
        return <button type="button" key={key} aria-pressed={group===key} onClick={()=>changeGroup(key)}>{labels[key]} <span>{formatted(count)}</span></button>
      })}
    </div>}
    {!focused&&group==='press'&&<p className="feed-note">{L('iMBC 연예 기사 게시일 기준','iMBC article publication dates','iMBC 記事の掲載日順')}</p>}
    {!focused&&<p className="feed-note">{member.reveal} — {today} {t('기록일 기준 · 날짜 미상은 마지막에 표시')}</p>}
    <div className="filters" data-social={focused}>
      {focused?<div className="x189-heading">
        <strong>#{member.en}</strong>
        <small aria-live="polite">{formatted(distinct.length)}{L('장',distinct.length===1?' photo':' photos','枚')}　{room?L('팬 계정 출처','Fan sources','ファンの投稿'):<a href="https://x.com/triplescosmos" target="_blank" rel="noopener noreferrer">@triplescosmos</a>}</small>
      </div>:<>
      <Select label={t('날짜 범위')} value={dateMode} onChange={dates} choices={[['all',t('전체')],['known',t('날짜 확인됨')],['unknown',t('날짜 미상')]]}/>
      <Select label={t('연도')} value={year} onChange={setYear} choices={[['all',t('전체')],...filters.years.map(v=>[v,v]as const)]}/>
      <Select label={t('활동기')} value={era} onChange={setEra} choices={[['all',t('전체')],...filters.eras]}/>
      <Select label={t('멤버 태그')} value={scope} onChange={setScope} choices={[['all',t('전체')],['solo',t('한 명')],['group',t('두 명 이상')]]}/>
      </>}
      <Select label={t('정렬')} value={sort} onChange={setSort} choices={focused?[['newest',t('최신순')],['oldest',t('오래된 순')]]:[['portraits',t('개인 사진 먼저')],['newest',t('최신순')],['oldest',t('오래된 순')]]}/>
    </div>
    {room&&<p className="room190-note">{L('팬 계정이 X에 공개한 사진으로 날짜와 멤버는 게시물 표기를 따릅니다','Dates and member tags follow fans’ public posts on X','日付とメンバーはファンがXで公開した投稿の表記に基づきます')}</p>}
    {focused&&<div className="socialLinks192">
      <TextLink href={href('archive','social',{member:member.id,source:channel})}>{L('SNS 모아보기','Social posts','SNSまとめ')}</TextLink>
      {room&&roomVideo192.filter(v=>v.member===member.id&&v.day<=today).map(v=>
        <TextLink key={v.post} href={'https://x.com/gapyeonghaus/status/'+v.post} external>
          {v.day}　{L('영상 '+v.count+'개 원문','Video post ('+v.count+')','動画 '+v.count+'本の投稿')}
        </TextLink>)}
    </div>}
    <FeedNote fallback={fallback}/>
    {!focused&&<div className="portrait-line"><p className="result-count" aria-live="polite">{formatted(distinct.length)}{t('점')}</p>
      {(sort!=='newest'||dateMode!=='all'||group!=='all'||scope!=='all'||year!=='all'||era!=='all')&&<button type="button" className="text-link" onClick={reset}>{t('필터 초기화')}</button>}</div>}
    {!focused&&!!handles.length&&<details className="portrait-attribution"><summary>{t('팬사이트 사진 더 보기')} X</summary>
      <div>{handles.map(handle=><a key={handle} target="_blank" rel="noopener noreferrer" href={'https://x.com/'+handle+'/media'}>@{handle}</a>)}
      <Source183 url={photography.source} label={t('목록 출처')} group={member.id}/></div>
    </details>}
    <div className="media-grid portrait-grid" ref={pages.section}>
      {pages.rows.map(photo=><PhotoCard key={photo.id} photo={photo} open={()=>setSelected(photo)}/>)}
    </div>
    {!items.length&&<Empty>{t('선택한 조건에 맞는 사진이 없어요')}</Empty>}
    <Pagination page={pages.page} size={pages.size} total={distinct.length} change={pages.move}/>
    {selected&&<PhotoModal photo={selected} photos={distinct} select={setSelected} onClose={()=>setSelected(null)}/>}
  </section>
}

function FullIndex({member,channel}:{member:Member;channel:Channel}) {
  const feed=useFeed('archive')
  const photos=useMemo(()=>feed.value.photos.filter(p=>p.members.includes(member.id)),[feed.value,member.id])
  return <Portraits member={member} channel={channel} photos={photos} fallback={feed.status==='fallback'}/>
}
export function MemberPhotos({member,channel='photos'}:{member:Member;channel?:Channel}){
  const id=member.id
  const [state,set]=useState<State>()
  useEffect(()=>{
    const snapshot=DataSyncService.archive.get()
    if(snapshot.status==='live' && snapshot.value.photos.some(p=>p.members.includes(id) && p.collection)){
      set({id,photos:snapshot.value.photos.filter(p=>p.members.includes(id))})
      return
    }
    const prior=cached.get(id)
    if(prior){
      set({id,photos:prior.rows})
      if(Date.now()-prior.time<300000)return
    }
    let active=true
    const controller=new AbortController()
    const timer=window.setTimeout(()=>controller.abort(),9000)
    void fetch(asset('data/member-photos/'+id+'.json'),{cache:'no-cache',signal:controller.signal}).then(async response=>{
      if(!response.ok)throw Error('Unavailable member feed')
      const {photos}=fromFeed('archive',await response.json())
      if(photos.length===0||photos.some(p=>!p.members.includes(id))||new Set(photos.map(p=>p.id)).size!==photos.length)throw Error('Invalid member feed')
      if(!active)return
      cached.delete(id)
      cached.set(id,{time:Date.now(),rows:photos})
      if(cached.size>4){const oldest=cached.keys().next().value;if(oldest)cached.delete(oldest)}
      set({id,photos})
    }).catch(()=>{if(active&&!prior)set({id,failed:true})}).finally(()=>window.clearTimeout(timer))
    return ()=>{active=false;window.clearTimeout(timer);controller.abort()}
  },[id])
  if(state?.id!==id)return <p role="status" className="feed-note">{t('사진을 불러오는 중')}</p>
  return 'failed' in state ? <FullIndex member={member} channel={channel}/> : <Portraits member={member} channel={channel} photos={state.photos}/>
}
