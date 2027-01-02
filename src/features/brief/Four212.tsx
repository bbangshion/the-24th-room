import {useMemo,useState} from 'react'
import {href,useRoute} from '../../app/routes'
import {dateText} from '../../app/dates'
import {useWav} from '../../app/wavState'
import {inHistory,PhotoModal,VideoModal} from '../../components/Cards'
import {Faces} from '../../components/Cast'
import {LazyImage,styleVar} from '../../components/ui'
import {memberIndex,videoLabels} from '../../data/catalog'
import {currentPortrait} from '../../data/currentPortrait'
import {useFeed} from '../../data/DataSyncService'
import type {Member,MemberId,Photo,Video} from '../../data/model'
import {t,useLocale} from '../../i18n/locale'
import {memberName,memberNames,nameFor,recordText} from '../../i18n/records'
import {useKstMinute} from '../archive/activity186'
import {albumPortrait,preferredCover,focusPoint} from '../members/portraitSet205'
import MemberMusic209 from '../members/MemberMusic209'
import {L,num,useLocal,storageWarning} from '../os/common'
import {fourArchive,withAtLeast,personalPhotos,priorities,readPriorities,type Priority,type Preferences} from './fourArchive212'
import './four212.css'

type Archive=ReturnType<typeof fourArchive>
type Watch=(v:Video)=>void
type Props={ids:MemberId[];onChange:(ids:MemberId[])=>void}
const labels=()=>({
 all:L('전체','All','すべて'),photo:L('사진','Photos','写真'),video:L('영상','Videos','動画'),
 stage:L('무대와 직캠','Stages & cams','ステージとチッケム'),parts:L('파트 분석','Live parts','パート分析')
})
const videoCount=(n:number)=>L('영상 '+num(n)+'편',num(n)+(n===1?' video':' videos'),'動画'+num(n)+'本')

function Cover({m,active,priority}:{m:Member;active:boolean;priority:Priority}){
 const look=preferredCover(m)
 return <a href={href('my','four',{member:m.id})} aria-current={active?'page':undefined}
   style={{...styleVar('--member212',m.color),...styleVar('--crop212',focusPoint(m,look))}}>
   <LazyImage as="span" src={look?albumPortrait(m,look):currentPortrait(m.id).image}
    backup={currentPortrait(m.id).image} alt="" label={m.id}/>
   <span className="fourCode212"><b>{m.id}</b><i/>{priority!=='all'&&<small>{labels()[priority]}</small>}</span>
   <span className="fourName212"><em>{m.en}</em>{memberName(m)!==m.en&&<strong>{memberName(m)}</strong>}</span>
 </a>
}

function ClipRows({rows,watch}:{rows:Archive['all'];watch:Watch}){
 const [shown,setShown]=useState(6)
 const {watched}=useWav()
 return <div className="fourResults212">
  {rows.slice(0,shown).map(({video,cast})=><button key={video.id} className="fourClip212" type="button"
    data-video={video.id} onClick={()=>watch(video)}>
    <time dateTime={video.date}>{dateText(video.date)}</time>
    <span><small>{t(videoLabels[video.kind])}{inHistory(video,watched)&&'　'+L('시청 완료','Watched','視聴済み')}</small>
     <strong>{recordText(video.title)}</strong></span>
    <span className="fourCast212"><Faces members={cast} limit={4}/>{memberNames(cast)}</span>
  </button>)}
  {shown<rows.length&&<button className="fourMore212" type="button" onClick={()=>setShown(n=>n+12)}>
    {L('영상 더 보기','Show more videos','もっと見る')}　{num(shown)} / {num(rows.length)}
  </button>}
 </div>
}

function Together({archive,watch}:{archive:Archive;watch:Watch}){
 const {pairs,shared}=archive
 const {watched}=useWav()
 const [filter,choose]=useState(''),[fresh,unseen]=useState(false)
 const pair=pairs.find(row=>row.key===filter)
 const filtered=pair?pair.rows:shared
 const rows=fresh?filtered.filter(({video})=>!inHistory(video,watched)):filtered
 const latest=filtered[0]?.video,first=filtered.at(-1)?.video
 const name=pair?memberNames([pair.left,pair.right]):L('함께 나온 영상','Together on screen','一緒に出演した動画')
 return <section className="fourTogether212" aria-label={L('함께 나온 영상','Shared videos','共演動画')}>
  <div className="fourPairs212" role="group" aria-label={L('두 명씩 보기','Choose a pair','ペアで選ぶ')}>
   {pairs.map(p=><button type="button" key={p.key} data-pair={p.key} aria-pressed={filter===p.key}
     onClick={()=>choose(filter===p.key?'':p.key)}>
     <Faces members={[p.left,p.right]}/><span>{memberNames([p.left,p.right])}</span><b>{num(p.rows.length)}</b>
   </button>)}
  </div>
  <div className="fourPanel212" aria-live="polite">
   <div><small>TOGETHER</small><h3>{name}</h3>
    <strong>{videoCount(filtered.length)}</strong>
    {pair&&<a href={href('lab','chemistry',{left:pair.left,right:pair.right,scenes:'1'})}>{L('두 사람의 케미 기록','Explore this pair','ペアの記録を見る')}</a>}
   </div>
   {first&&latest?<>{[first,latest].map((v,i)=><button key={i} type="button" onClick={()=>watch(v)}>
     <small>{i?L('가장 최근 영상','Latest video','いちばん新しい動画'):L('처음 기록된 영상','Earliest video','最初の記録')}</small>
     <time dateTime={v.date}>{dateText(v.date)}</time>
     <span>{recordText(v.title)}</span>
   </button>)}</>:<p>{L('아직 함께 나온 기록을 찾지 못했어요','No shared appearances found yet','共演記録はまだありません')}</p>}
  </div>
  <p className="fourNote212">{L('한 영상에 출연한 멤버를 기준으로 모았어요　24인 전체와 제목에만 나온 이름은 뺐어요',
    'Credits refer to the same video and may include separate scenes　Full-group and title-only credits are excluded',
    '同じ動画の出演記録です　24人全員とタイトルだけの名前は除きました')}</p>
  <div className="fourSort212">
   <button type="button" aria-pressed={fresh} onClick={()=>unseen(!fresh)}>{L('안 본 영상만','Unwatched only','未視聴のみ')}</button>
   <span>{videoCount(rows.length)}</span>
  </div>
  {rows.length?<ClipRows key={filter+fresh} rows={rows} watch={watch}/>:fresh&&!!filtered.length&&
   <p>{L('여기까지 다 보셨어요','You’re all caught up','すべて視聴済みです')}</p>}
 </section>
}

function Focus({member,archive,mode,choose,watch}:{member:Member;archive:Archive;mode:Priority;choose:(mode:Priority)=>void;watch:Watch}){
 const feed=useFeed('archive')
 const today=useKstMinute().slice(0,10)
 const [opened,view]=useState<Photo>()
 const [limit,show]=useState(4)
 const id=member.id
 const photos=useMemo(()=>personalPhotos(feed.value.photos,id,today),[feed.value.photos,id,today])
 const rows=archive.all.filter(row=>row.cast.includes(id)&&(mode!=='stage'||['stage','fancam'].includes(row.video.kind)))
 const names=labels()
 return <section className="fourFocus212" data-focus={id} aria-label={memberName(member)}>
   <div className="fourBio212">
    <h3>{memberName(member)}</h3>
    <a href={href('members',id)}>{L('프로필','Profile','プロフィール')}</a>
    <a href={href('members',id,undefined,'history')}>{L('활동 연대기','Timeline','活動年表')}</a>
    <a href={href('members',id,undefined,'gallery')}>{L('사진과 영상','Full archive','写真と動画')}</a>
   </div>
   <div className="fourSort212" role="group" aria-label={L('먼저 볼 기록','Preferred view','最初に見る記録')}>
    {priorities.map(p=><button key={p} type="button" data-view={p}
      aria-pressed={p===mode} onClick={()=>{choose(p);show(4)}}>{names[p]}</button>)}
   </div>
   <p className="fourNote212">{L('다음에도 이 멤버는 선택한 탭부터 열려요','This tab is remembered for each member on this device','次回もこのメンバーは選んだタブから開きます')}</p>
   {(mode==='photo'||mode==='all')&&<>
    <div className="fourPhotos212">
     {photos.slice(0,limit).map(p=><button type="button" onClick={()=>view(p)} key={p.id}>
      <LazyImage as="span" src={p.image} alt="" label={memberName(member)}/>
      <time dateTime={p.date}>{dateText(p.date)}</time><span>{recordText(p.title)}</span>
     </button>)}
    </div>
    {mode==='photo'&&photos.length>limit&&<button type="button" className="fourMore212" onClick={()=>show(n=>n+8)}>
      {L('사진 더 보기','More photos','写真をもっと見る')}　{limit} / {num(photos.length)}
    </button>}
    {!photos.length&&<p className="fourNote212">{feed.status==='fallback'?L('저장된 개인 사진을 찾는 중이에요','Checking the photo archive','写真を確認中です'):L('날짜가 확인된 개인 사진이 없어요','No dated solo photos yet','日付のある個人写真はまだありません')}</p>}
   </>}
   {mode!=='photo'&&mode!=='parts'&&(rows.length?
    <ClipRows key={mode} rows={mode==='all'?rows.slice(0,4):rows} watch={watch}/>:
    <p className="fourNote212">{L('이 분류에 담긴 영상이 없어요','No videos in this category','この分類の動画はありません')}</p>)}
   {(mode==='parts'||mode==='all')&&<MemberMusic209 member={member}/>}
   {opened&&<PhotoModal photo={opened} photos={photos} select={view} onClose={()=>view(undefined)}/>}
 </section>
}

export default function Four212({ids}:Props){
 useLocale()
 const feed=useFeed('videos')
 const stamp=useKstMinute()
 const picks=[...new Set(ids)].filter(id=>memberIndex.has(id)).slice(0,4)
 const key=picks.join('-')
 const archive=useMemo(()=>fourArchive(feed.value.items,picks,stamp),[feed.value.items,key,stamp])
 const member=useRoute().query.get('member') as MemberId|null
 const focus=member&&picks.includes(member)?memberIndex.get(member):undefined
 const [raw,save,failed]=useLocal<Preferences>('four.focus212',{})
 const prefs=readPriorities(raw)
 const [opened,watch]=useState<Video>()
 const [threshold,setThreshold]=useState(2)
 return <section className="four212" aria-label="MY FOUR">
  <nav className="fourCovers212" aria-label={L('멤버별 기록','Member journals','メンバー別の記録')}>
   {picks.map(id=><Cover key={id} m={memberIndex.get(id)!} active={id===focus?.id} priority={prefs[id]||'all'}/>)}
  </nav>
  {failed&&<p role="status">{storageWarning()}</p>}
  {feed.status!=='live'&&<p className="fourNote212">{L('현재 이 기기에 남은 영상 기록을 기준으로 보여드려요','Showing the video records available on this device','端末に残る動画の記録を表示しています')}</p>}
  {focus?<><a className="fourBack212" href={href('my','four')}>{L('함께 나온 영상 보기','View shared videos','共演動画を見る')}</a>
    <Focus key={focus.id} member={focus} archive={archive} mode={prefs[focus.id]||'all'}
      choose={p=>save({...prefs,[focus.id]:p})} watch={watch}/></>:<>
    <div className="fourSort212 fourThreshold212">
     <h3>{L('우리 넷의 케미','Our four','4人の記録')}</h3>
     {[2,3,4].map((n,i)=><button key={n} type="button" aria-pressed={threshold===n} data-count={n} onClick={()=>setThreshold(n)}>
      {[L('둘 이상','2 or more','2人以上'),L('셋 이상','3 or more','3人以上'),L('네 명 모두','All four','4人全員')][i]}
     </button>)}
    </div>
    <Together key={key+threshold} archive={withAtLeast(archive,threshold)} watch={watch}/>
  </>}
  {opened&&<VideoModal video={opened} onClose={()=>watch(undefined)}/>}
 </section>
}
