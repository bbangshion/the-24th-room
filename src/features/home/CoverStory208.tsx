import {useEffect, useMemo, useRef, useState} from 'react'
import {href} from '../../app/routes'
import {VideoModal} from '../../components/Cards'
import {Modal} from '../../components/ui'
import {members, releases} from '../../data/catalog'
import {asset, DataSyncService, useFeed} from '../../data/DataSyncService'
import type {Member, Release, Video} from '../../data/model'
import {useLocale} from '../../i18n/locale'
import {L} from '../../i18n/inline183'
import {memberName, recordText} from '../../i18n/records'
import {useKstMinute} from '../archive/activity186'
import {albumPortrait, firstLook, focusPoint, preferredCover} from '../members/portraitSet205'
import {cover208} from './cover208'
import {homeLabel} from './homeLabel'
import {storyFilms208} from './storyFilms208'
import ReleaseCards208 from './ReleaseCards208'
import './coverStory208.css'

const albums=[cover208.album,cover208.companion].map(id=>releases.find(r=>r.id===id))
  .filter((r):r is Release=>!!r)
const issue=albums.find(r=>r.id===cover208.album)
const number=(n:number)=>String(n).padStart(2,'0')
const date=(d?:string)=>d?.replaceAll('-',' / ')
const look=(m:Member)=>preferredCover(m)||firstLook[m.index-1]
// Vertical frames in the 24 existing concept sets, in S-number order.
// Other frames are 3:2. No portrait is cropped to fill a landscape spread.
const upright=['','12','','12','1','1','13','13','','','','','','2','2','12','3','2','12','12','12','1','1','1']
function companions(m:Member,frame:number){
  const vertical=upright[m.index-1]
  if(!vertical?.includes(String(frame)))return []
  return [1,2,3].filter(i=>i!==frame&&(vertical.length===1||vertical.includes(String(i))))
}
type Films=ReturnType<typeof storyFilms208>
type Play=(video:Video)=>void

function Plate({member,behind,play}:{member?:Member;behind?:Video;play:Play}){
  const [frame,setFrame]=useState(()=>member?look(member):1)
  const [zoom,enlarge]=useState(0)
  const adjacent=member?companions(member,frame):[]
  const title=member?memberName(member):'tripleS'
  const labelFor=(n:number)=>member?member.id+' '+title+'   Andless   '+number(n)
    :L('흰 옷을 입고 계단에 모인 트리플에스 스물네 명','All 24 members of tripleS together in white','白い衣装で階段に集まったtripleSの24人')
  const alt=labelFor(frame)
  const imageFor=(n:number)=>asset(member?albumPortrait(member,n,true):cover208.photo(1536))
  const photo=imageFor(frame)
  const expand=L('사진 크게 보기','Enlarge photo','写真を拡大')
  return <article className="plate208" data-member={member?.id||'group'}>
    <div className="gallery208" data-extra={adjacent.length}>
      <button type="button" className="print208" aria-label={expand+'   '+alt} onClick={()=>enlarge(frame)}>
        <img key={photo} src={photo} alt={alt} fetchPriority="high"/>
      </button>
      {adjacent.length>0&&<div className="adjacent208">{adjacent.map(i=>
        <button key={i} type="button" aria-label={expand+'   '+labelFor(i)} onClick={()=>enlarge(i)}>
          <img loading="lazy" src={imageFor(i)} alt={labelFor(i)}/>
        </button>)}</div>}
    </div>
    <div className="paper208">
      <div className="folio208"><span>{member?.id||'tripleS'}</span><span>LOVE&amp;POP &nbsp; PT 02</span></div>
      <div className="storyText208">
        <h2>{member?.en||'Andless'}</h2>
        {member?<><h3>{title===member.en?member.ko:title}</h3>
          <div className="frames208" role="group" aria-label={L('개인 콘셉트 사진','Concept photographs','個人コンセプト写真')}>
            {[1,2,3].map(i=><button key={i} type="button" aria-label={title+' '+number(i)} aria-pressed={frame===i} onClick={()=>setFrame(i)}>
              <img src={asset(albumPortrait(member,i))} alt="" style={{objectPosition:focusPoint(member,i)+' center'}}/>
              <span>{number(i)}</span>
            </button>)}
          </div>
        </>:<>
          <h3>{L('스물넷을 한 장에 담던 날','Twenty-four in one frame','24人が一枚に収まった日')}</h3>
          <p>{L('단체 사진을 보면 늘 같은 버릇이 나와요\n한 명씩 눈을 맞추다 보면 어느새 지연이까지\n그러고는 다시 서연이부터 봐요',
            'I always do this with a group photo\nOne face at a time, all the way to JiYeon\nThen I start again with SeoYeon',
            '集合写真を見るときはいつも同じ\nひとりずつ目を合わせてジヨンまで来たら\nまたソヨンからもう一度')}</p>
        </>}
      </div>
      <div className="actions208">
        {member?<a href={href('members',member.id)}>{L('멤버 기록','Member archive','メンバーの記録')}</a>
          :behind&&<button type="button" data-film={behind.id} onClick={()=>play(behind)}>{L('촬영 비하인드 보기','Behind the shoot','撮影の舞台裏')}</button>}
        <button type="button" onClick={()=>enlarge(frame)}>{expand}</button>
      </div>
    </div>
    {zoom>0&&<Modal label={labelFor(zoom)} className="loupe208" onClose={()=>enlarge(0)}><img src={imageFor(zoom)} alt={labelFor(zoom)}/></Modal>}
  </article>
}

function Discography({mv,play}:{mv:Video[];play:Play}){
  const [id,select]=useState(cover208.album)
  const release=albums.find(r=>r.id===id)||albums[0]
  if(!release)return null
  const single=release.id===cover208.album
  const label=L('뮤직비디오 보기','Watch MV','MVを見る')
  return <section className="records208">
    <h3>{L('두 장의 음반','The records','ふたつの作品')}</h3>
    <div className="sleeves208">
      {albums.map(r=><button type="button" key={r.id} onClick={()=>select(r.id)} aria-pressed={r.id===release.id}>
        <img loading="lazy" src={asset('media/albums/'+r.id+'.webp')} alt=""/>
        <span>{r.id===cover208.album?'Andless':'LOVE&POP pt.1'}</span>
      </button>)}
    </div>
    <div className="trackhead208"><span>{single?'SINGLE':'ALBUM'}</span><time dateTime={release.date}>{date(release.date)}</time></div>
    <ol key={release.id} aria-label={L('수록곡','Track list','収録曲')}>
      {release.tracks.map((t,i)=>{
        const video=mv.find(v=>v.id===t.video)
        return <li key={i}><span>{number(i+1)}</span><strong>{homeLabel(t.title)}</strong>
          {video&&<button type="button" data-film={video.id} aria-label={t.title+' '+label} onClick={()=>play(video)}>MV</button>}
        </li>
      })}
    </ol>
    <a href={release.source} target="_blank" rel="noopener noreferrer">{L('앨범 정보','Album details','アルバム情報')}</a>
  </section>
}

const locations:Record<string,[string,string,string]>={
  '4nqvTKZdKlY':['방콕','Bangkok','バンコク'],'Os6THyFtIM8':['도쿄','Tokyo','東京'],
  'szUF-Ttv_ZU':['타이베이','Taipei','台北'],'2QCmz2S_TcU':['서울','Seoul','ソウル']
}
function filmTitle(v:Video){
  switch(v.id){
    case 'KUbtFCuYOBw':return L('Andless 재킷 촬영','Andless photo shoot','Andless ジャケット撮影')
    case '0talaqW7xZA':return L('Andless 뮤직비디오 첫날','Andless MV Day 1','Andless MV 撮影初日')
    case 'EWztG9YCMp8':return L('Andless 뮤직비디오 둘째 날','Andless MV Day 2','Andless MV 撮影二日目')
    case 'S7dzyUNfrBs':return L('Andless 음악방송 비하인드','Andless backstage','Andless 音楽番組の舞台裏')
    case 'uqJ6GDJSyfY':return 'Andless'
    case '6q8UMVXhXsE':return 'Baby Flower'
  }
  if(locations[v.id])return 'Baby Flower   '+L(...locations[v.id])
  if(v.broadcast)return v.broadcast.song+'   '+recordText(v.broadcast.show)
  return homeLabel(recordText(v.title))
}

function FilmLibrary({films,play}:{films:Films;play:Play}){
  const [category,select]=useState<keyof Films>('behind')
  const labels:Record<keyof Films,string>={behind:L('비하인드','Behind','舞台裏'),mv:'MV',signal:'SIGNAL',stage:L('음악방송','Stages','音楽番組')}
  const [all,expand]=useState(false)
  const list=films[category]
  return <section className="cinema208">
    <h3>{L('영상으로 돌아보는 그날','Back on set','映像で振り返るあの日')}</h3>
    <div className="cuts208" role="group" aria-label={L('영상 종류','Films','映像の種類')}>
      {(Object.keys(labels) as (keyof Films)[]).map(key=><button type="button" key={key} aria-pressed={category===key} onClick={()=>{select(key);expand(false)}}>
        {labels[key]} <span>{films[key].length}</span>
      </button>)}
    </div>
    {list.length===0&&<p role="status">{L('지금 볼 수 있는 영상이 없어요','No videos available right now','今見られる映像はありません')}</p>}
    {list.slice(0,all?list.length:5).map(v=><button key={v.id} type="button" className="cut208" data-film={v.id} onClick={()=>play(v)}>
      <time dateTime={v.date}>{date(v.date)}</time><strong>{filmTitle(v)}</strong>
      <span>{L('재생','Play','再生')}</span>
    </button>)}
    {list.length>5&&<button type="button" className="more208" aria-expanded={all} onClick={()=>expand(!all)}>
      {all?L('접기','Show less','閉じる'):L('나머지 '+(list.length-5)+'편 보기','Show '+(list.length-5)+' more','残り'+(list.length-5)+'本を見る')}
    </button>}
  </section>
}

export default function CoverStory208({query}:{query:URLSearchParams}){
  useLocale()
  const portraits=query.get('view')==='members'
  const member=members.find(m=>m.id===query.get('member'))||(portraits&&query.get('group')!=='1'?members[0]:undefined)
  const back=href('home',undefined,portraits?{view:'members'}:undefined)
  const [video,play]=useState<Video>()
  const {value,status}=useFeed('videos')
  const stamp=useKstMinute()
  const films=useMemo(()=>storyFilms208(value.items,stamp,member?.id),[value.items,stamp,member])
  const [syncing,setSyncing]=useState(true)
  function retryVideos(force:boolean){
    setSyncing(true)
    Promise.resolve(DataSyncService.videos.refresh(force)).finally(()=>setSyncing(false))
  }
  useEffect(()=>retryVideos(false),[])
  const top=useRef<HTMLDivElement>(null)
  const [looks]=useState(()=>members.map(look))
  useEffect(()=>{if(top.current&&top.current.getBoundingClientRect().top<0)top.current.scrollIntoView({block:'start'})},[member])
  const target=(m?:Member)=>href('home','story',{...portraits&&{view:'members'},...m&&{member:m.id},...!m&&portraits&&{group:'1'}})
  const full=L('완전체','All 24','全員')
  return <div className="wrap story208" ref={top}>
    <header className="mast208"><a href={back}>{L('홈 표지','Home cover','ホームの表紙')}</a>
      <h1>Cover <em>Story</em></h1><span>THE 24TH</span>
    </header>
    <Plate key={member?.id||'group'} member={member} behind={films.behind.find(v=>v.id==='KUbtFCuYOBw')} play={play}/>
    <nav className="book208" aria-label={L('표지 선택','Choose a photograph','表紙を選択')}>
      <div className="folio208">
        <h3>{L('스물네 명의 개인 화보','Portraits of all 24','24人のポートレート')}</h3>
        {member?.officialPost&&<a className="source208" href={member.officialPost} target="_blank" rel="noopener noreferrer">{L('공식 사진','Official photos','公式写真')}</a>}
        <a aria-current={!member?'page':undefined} href={target()}>{full}</a>
      </div>
      <div className="sheet208">{members.map((m,i)=><a key={m.id} aria-current={member===m?'page':undefined} aria-label={m.id+' '+memberName(m)} href={target(m)}>
        <img src={asset(albumPortrait(m,looks[i]))} loading="lazy" alt="" style={{objectPosition:focusPoint(m,looks[i])+' center'}}/>
        <span><small>{m.id}</small>{memberName(m)}</span>
      </a>)}</div>
    </nav>
    <section className="chapter208">
      <div className="folio208"><h2>LOVE&amp;POP</h2><span>{member?member.id+'   '+memberName(member):'tripleS'}</span></div>
      <p>{L('여름엔 네 도시에서 피어난 Baby Flower를 따라갔고 가을엔 Andless로 다시 모인 스물넷을 만났어요',
        'In summer we followed Baby Flower across four cities, then saw all 24 come together again for Andless in autumn',
        '夏は4つの街で咲いたBaby Flowerを追いかけて、秋はAndlessで再び集まった24人に会いました')}</p>
      <div className="spreads208">
        <Discography mv={films.mv} play={play}/>
        <div>
          {status==='fallback'&&<div className="feed208" role="status">{syncing?L('영상을 불러오고 있어요','Loading films','映像を読み込み中'):<>
            <span>{L('저장된 영상 목록만 보여요','Only saved listings are available','保存済みの映像リストのみ表示中')}</span>
            <button type="button" onClick={()=>retryVideos(true)}>{L('다시 불러오기','Retry','再読み込み')}</button>
          </>}</div>}
          {(!syncing||status!=='fallback')&&<FilmLibrary key={member?.id} films={films} play={play}/>}
        </div>
      </div>
    </section>
    {issue&&<ReleaseCards208 member={member} date={issue.date}/>}
    <footer className="folio208"><a href={back}>{L('홈 표지','Home cover','ホームの表紙')}</a><a href={href('members',member?.id)}>{L('멤버 기록','Member archive','メンバーの記録')}</a></footer>
    {video&&<VideoModal video={video} autoPlay onClose={()=>play(undefined)}/>}
  </div>
}
