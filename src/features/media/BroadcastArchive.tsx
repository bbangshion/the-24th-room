import {href} from '../../app/routes'
import {showId} from '../records/shows'
import {L,storageWarning,useLocal} from '../os/common'
import {useWav} from '../../app/wavState'
import {acknowledge203,groupClips203,readFollows203,stageKey,stageUpdates203,type Clip203 as Clip,type Follow203} from './stage203'
import '../records/records.css'
import {Cast,Face,Faces} from '../../components/Cast'
import { useDeferredValue, useMemo, useState } from 'react'
import { Play } from 'lucide-react'
import { dateText } from '../../app/dates'
import { Empty, FeedNote, Pagination, Select, TextSearch, formatted, usePagination } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { nameFor, optionsForMembers, recordText } from '../../i18n/records'
import { registerCopy, t, useLocale } from '../../i18n/locale'
import type { Video } from '../../data/model'
import { recordIndex, searchText, sortedOptions } from '../../data/search'
import './broadcast.css'

registerCopy({
  '그 외 무대':['Other stages','その他のステージ'],
  '방송일':['Air date','放送日'],
  '방송 월':['Month','放送月'],
  '음악방송':['Music show','音楽番組'],
  '활동곡':['Song','活動曲'],
  '방송일순':['Air date order','放送日順'],
  '최근 방송부터':['Newest first','新しい順'],
  '첫 방송부터':['Oldest first','古い順'],
  '전체 방송':['Full show','番組全編'],
  '앙코르':['Encore','アンコール'],
  '본무대':['Stage','本放送'],
  '단체캠':['Group cam','グループ映像'],
  '개인 직캠':['Member cams','個人映像'],
  '직캠이 있는 멤버':['Member with focus cam','個人映像のあるメンバー'],
  '방송 {0}일 · 영상 {1}개':['{0} dates {1} videos','放送日 {0}日 動画 {1}本'],
  '방송일, 곡명, 멤버':['Air date, song, member','放送日、曲名、メンバー'],
  '전체 조건 초기화':['Clear filters','条件をリセット'],
  '더 쇼':['The Show','THE SHOW'],
  '엠카운트다운':['M Countdown','M COUNTDOWN'],
  '쇼챔피언':['Show Champion','SHOW CHAMPION'],
  '쇼! 음악중심':['Show! Music Core','ショー！音楽中心'],
  '뮤직뱅크':['Music Bank','ミュージックバンク'],
  'SBS 인기가요':['SBS Inkigayo','SBS 人気歌謡'],
  'KBS 가요대축제':['KBS Song Festival','KBS 歌謡祭'],
})

type Song={show:string;song:string;clips:Clip[]}
const all=['all','전체'] as const
const priority={stage:0,group:1,focus:2}
const isClip=(video:Video):video is Clip=>!!video.broadcast && !!video.date
const cutLabel=(video:Clip)=>video.broadcast.edition?t(video.broadcast.edition==='full'?'전체 방송':'앙코르'):video.broadcast.cut==='focus'?nameFor(video.members[0]):t(video.broadcast.cut==='group'?'단체캠':'본무대')
type WatchButton={following:boolean;toggle:()=>void;disabled:boolean}
function Program({group,open,follow}:{group:Song;open:(video:Video)=>void;follow:WatchButton}) {
  const {song,show,clips}=group
  const [main]=clips
  const cams=clips.filter(v=>v.broadcast.cut==='focus')
  return <article className="show-performance">
    <button type="button" className="show-screen" aria-label={t('{0} 재생',t(show)+' '+recordText(main.title))} onClick={()=>open(main)}>
      <VideoThumbnail id={main.id} label={cutLabel(main)} unavailable={main.unavailable}/>
      <Play size={18} fill="currentColor" aria-hidden/>
    </button>
    <div className="show-titles"><span className="eyebrow">{t(show)}</span><h3>{recordText(song)}</h3>
      <a className="recordLink" href={href('media','record',{event:showId(main.date,show)})}>{L('회차 기록','Show record','放送記録')}</a>
      <Cast video={main}/><div className="show-actions">
        {clips.filter(v=>v.broadcast.cut!=='focus').map(v=>
          <button key={v.id} title={recordText(v.title)} type="button" onClick={()=>open(v)}>{v!==main&&<Faces members={v.members} limit={2}/>}<Play size={12} aria-hidden/>{cutLabel(v)}</button>)}
        <button className="watch203" type="button" disabled={follow.disabled} aria-pressed={follow.following} onClick={follow.toggle}>
          {follow.following?L('팔로우 중','Following','フォロー中'):L('이 무대 팔로우','Follow stage','このステージをフォロー')}
        </button>
      </div>
    </div>
    {!!cams.length&&<details className="show-cams">
      <summary>{t('개인 직캠')} <span>{formatted(cams.length)}</span></summary>
      <div>{cams.map(v=><button key={v.id} type="button" title={recordText(v.title)} onClick={()=>open(v)}>
        <Face id={v.members[0]}/><span>{v.members[0]}</span> {cutLabel(v)}</button>)}</div>
    </details>}
  </article>
}

function useStageWatch(rows:Clip[],fallback:boolean) {
  const {favorites}=useWav()
  const [raw,save,failed]=useLocal<unknown>('stage203',[])
  const follows=useMemo(()=>readFollows203(raw),[raw])
  const groups=useMemo(()=>groupClips203(rows),[rows])
  const updates=useMemo(()=>stageUpdates203(follows,groups,favorites),[follows,groups,favorites])
  const remove=(k:string)=>save(follows.filter(f=>stageKey(f)!==k))
  const button=(group:Song)=>{
    const entry:Follow203={show:group.show,song:group.song,date:group.clips[0].date,seen:[]}
    const k=stageKey(entry),clips=groups.get(k)??[]
    const following=follows.some(f=>stageKey(f)===k)
    return {following,disabled:!following&&(fallback||!clips.length),toggle:()=>following?remove(k):save([acknowledge203(entry,clips),...follows])}
  }
  const read=(k:string)=>save(follows.map(f=>stageKey(f)===k?acknowledge203(f,groups.get(k)??[]):f))
  const total=updates.reduce((n,u)=>n+u.fresh.length,0)
  return {favorites,updates,button,remove,read,failed,total}
}

function FollowShelf({watch,open,fallback}:{watch:ReturnType<typeof useStageWatch>;open:(video:Video)=>void;fallback:boolean}){
  const {updates,favorites,read,remove,total}=watch
  if(!updates.length)return null
  return <details className="stage203">
    <summary>{L('팔로우한 무대','Followed stages','フォロー中のステージ')} {formatted(updates.length)}
      <strong aria-live="polite">{fallback?L('목록 확인 중','Checking archive','一覧を確認中'):L('새 영상 ','New clips ','新着動画 ')+formatted(total)}</strong>
    </summary>
    <p>{L('이 기기에서 팔로우한 뒤로 추가된 영상을 모아요. 최애 직캠이 먼저 보여요','New clips since you followed on this device, with favorite member cams first','この端末でフォローした後に追加された動画です。推しの個人映像を先に表示します')}</p>
    {updates.map(({entry,k,clips,fresh})=><div key={k} className="stage203-row">
      <div className="stage203-head">
        <div><small>{dateText(entry.date)}　{t(entry.show)}</small><b>{recordText(entry.song)}</b></div>
        <button type="button" onClick={()=>remove(k)}>{L('팔로우 해제','Unfollow','フォロー解除')}</button>
      </div>
      {!fallback&&(!clips.length?<small>{L('저장한 무대의 영상 목록을 확인 중이에요','Waiting for this stage to return to the feed','保存したステージの動画一覧を確認中です')}</small>
        :!fresh.length?<a className="recordLink" href={href('media','record',{event:showId(entry.date,entry.show)})}>{L('회차 기록','Show record','放送記録')}</a>
        :<div className="show-actions">
          {fresh.map(v=><button key={v.id} type="button" title={recordText(v.title)} onClick={()=>open(v)}>
            <Play size={12} aria-hidden/>{cutLabel(v)}
            {v.broadcast.cut==='focus'&&favorites.includes(v.members[0])&&<strong>{L('최애','Favorite','推し')}</strong>}
          </button>)}
          <button type="button" className="watch203" onClick={()=>read(k)}>{L('이 무대 읽음 표시','Mark stage as read','このステージを既読にする')}</button>
        </div>)}
    </div>)}
  </details>
}

type Props={source:Video[];params:URLSearchParams;open:(video:Video)=>void;fallback:boolean}
export default function BroadcastArchive({source,params,open,fallback}:Props) {
  const [member,setMember]=useState(params.get('member')||'all')
  const [year,setYear]=useState('all')
  const [month,setMonth]=useState('all')
  const [song,setSong]=useState('all')
  const [show,setShow]=useState(params.get('show')||'all')
  const [order,setOrder]=useState('desc')
  const [query,setQuery]=useState(params.get('q')||'')
  const text=searchText(useDeferredValue(query))
  const locale=useLocale()
  const rows=useMemo(()=>source.filter(isClip),[source])
  const watch=useStageWatch(rows,fallback)
  const options=useMemo(()=>({
    years:sortedOptions(rows.map(v=>v.date.slice(0,4)),'desc'),
    songs:sortedOptions(rows.map(v=>v.broadcast.song)),
    shows:sortedOptions(rows.map(v=>v.broadcast.show)),
  }),[rows])
  const months=useMemo(()=>sortedOptions(rows.filter(v=>year==='all'||v.date.startsWith(year)).map(v=>v.date.slice(5,7))),[rows,year])
  const searching=!!text
  const index=useMemo(()=>searching?rows.map(v=>recordIndex(v)+' '+searchText(recordText(v.title))+' '+v.date.replaceAll('-','')):[],[rows,searching,locale])
  const days=useMemo(()=>{
    const byDate=new Map<string,Map<string,Song>>()
    const terms=text.split(' ').filter(Boolean)
    rows.forEach((v,i)=>{
      const {show:program,song:track,cut}=v.broadcast
      if (year!=='all' && !v.date.startsWith(year) || month!=='all' && v.date.slice(5,7)!==month ||
          song!=='all' && track!==song || show!=='all' && show!==program ||
          member!=='all' && (cut!=='focus'||v.members[0]!==member) || !terms.every(term=>index[i].includes(term))) return
      const day=byDate.get(v.date)??new Map<string,Song>()
      const key=program+'|'+track
      const group=day.get(key)??{show:program,song:track,clips:[] as Clip[]}
      group.clips.push(v)
      day.set(key,group)
      byDate.set(v.date,day)
    })
    return [...byDate].map(([date,entries])=>{
      const groups=[...entries.values()]
      for (const {clips} of groups) clips.sort((a,b)=>priority[a.broadcast.cut]-priority[b.broadcast.cut]||
        (a.members[0]??'').localeCompare(b.members[0]??'')||a.id.localeCompare(b.id))
      return {date,groups,count:groups.reduce((sum,g)=>sum+g.clips.length,0)}
    }).sort((a,b)=>a.date.localeCompare(b.date)*(order==='desc'?-1:1))
  },[rows,index,year,month,song,show,member,text,order])
  const page=usePagination(days,[year,month,song,show,member,text,order].join('|'),10)
  const reset=()=>{setQuery('');setMember('all');setYear('all');setMonth('all');setSong('all');setShow('all');setOrder('desc')}
  return <>
    {watch.failed&&<p role="alert">{storageWarning()}</p>}
    <FollowShelf watch={watch} open={open} fallback={fallback}/>
    <div className="filters show-filters">
      <TextSearch value={query} onChange={setQuery} label={t('영상 검색')} placeholder={t('방송일, 곡명, 멤버')}/>
      <Select label={t('연도')} value={year} onChange={value=>{setYear(value);setMonth('all')}} choices={[all,...options.years]}/>
      <Select label={t('방송 월')} value={month} onChange={setMonth} choices={[all,...months]}/>
      <Select label={t('음악방송')} value={show} onChange={setShow} choices={[all,...options.shows]}/>
      <Select label={t('활동곡')} value={song} onChange={setSong} choices={[all,...options.songs]}/>
      <Select label={t('직캠이 있는 멤버')} value={member} onChange={setMember} choices={[all,...optionsForMembers()]}/>
      <Select label={t('방송일순')} value={order} onChange={setOrder} choices={[['desc','최근 방송부터'],['asc','첫 방송부터']]}/>
    </div>
    <FeedNote fallback={fallback}/>
    <div className="show-count"><span role="status">{t('방송 {0}일 · 영상 {1}개',formatted(days.length),formatted(days.reduce((n,d)=>n+d.count,0)))}</span>
      <button type="button" onClick={reset}>{t('전체 조건 초기화')}</button></div>
    <div ref={page.section} className="show-days">{page.rows.map(day=>
      <section key={day.date} aria-label={t('방송일')+' '+day.date}>
        <h2><time dateTime={day.date}>{dateText(day.date)}</time><span>{String(day.count).padStart(2,'0')} {t(day.count===1?'VIDEO':'VIDEOS')}</span></h2>
        <div>{day.groups.map(group=><Program key={group.show+'|'+group.song} group={group} open={open} follow={watch.button(group)}/>)}</div>
      </section>)}
    </div>
    {!days.length&&<Empty>{t('조건에 맞는 영상이 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={days.length} change={page.move}/>
  </>
}
