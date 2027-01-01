import '../archive/seasonCopy191'
import { wording } from '../../i18n/wording.js'
import './profile71.css'
import {useKstMinute,upcoming186} from '../archive/activity186'
import Journal from './Journal'
import SectionArt from '../../components/SectionArt'
import {registerCopy as addCaptions} from '../../i18n/locale'
import { MemberPhotos } from './PortraitIndex'
import { activityTitle,memberName, memberFullName, optionsForMembers, recordText } from '../../i18n/records'
import { t, getLocale } from '../../i18n/locale'
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import { lazy,Suspense,useDeferredValue, useMemo, useState } from 'react'
import { dateText,useToday } from '../../app/dates'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { toggleFavorite, useWav } from '../../app/wavState'
import { ActivityLine, MemberCard, MemberPortrait, PortraitCredit } from '../../components/Cards'
import { ObjektCard, ObjektModal } from '../objekt/ObjektCards'
import { Bars, ReleaseList } from '../../components/Statistics'
import { Empty, External, Eyebrow, FeedNote, Heading, Pagination, SectionTitle, Select, Tabs, TextLink, TextSearch, formatted, usePagination } from '../../components/ui'
import { columns, core, dimensionIndex, dimensions, memberIndex, members, releases, studioMembers } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { Member, MemberId, Objekt } from '../../data/model'
import { matchWords, searchText, sortedOptions } from '../../data/search'

const memberTabs=[['profile','프로필'],['history','활동 연대기'],['gallery','사진 영상'],['objekt','Objekt 디스코그래피'],['dna','DNA']] as const
const any = ['all','전체'] as const
function Directory() {
  const [q,setQ]=useState('')
  const search=useDeferredValue(q)
  const [filter,setFilter]=useState('all')
  const filters=[any,...columns.map(item=>[item.id,item.title] as const),['studio',t('개인 아카이브 4인')] as const]
  const visible=members.filter(m=>matchWords(searchText(`${m.id} S${m.index} ${m.ko} ${m.en} ${m.ja} ${m.fullName} ${m.fullNameEn}`),search)&&
    (filter==='all'||(filter==='studio'?!!m.feature:m.representative===filter)))
  return <div className="wrap page">
    <Heading art={<SectionArt kind="members"/>} tag="MEMBER ARCHIVES" title="Members" description={t('서연이부터 지연이까지, 보고 싶은 멤버를 골라보세요')}/>
    <div className="feature-archives" aria-label={t('멤버 개인 아카이브')}>{studioMembers.map(member=><a href={href('members',member.id)} key={member.id}>
      <MemberPortrait member={member}/><div><Eyebrow>{member.feature?.label}</Eyebrow><strong>{memberName(member)}</strong><span>{member.id} {member.en}</span></div>
    </a>)}</div>
    <div className="filters"><TextSearch label={t('멤버 검색')} value={q} onChange={setQ} placeholder={t('이름, 영문명 또는 S넘버')}/><Select label={t('멤버 바로가기')} value="" onChange={id=>{if(id)window.location.hash=href('members',id)}} choices={[["",t('멤버 선택')],...optionsForMembers()]}/></div>
    <Tabs label={t('디멘션으로 멤버 필터')} value={filter} onChange={setFilter} choices={filters}/>
    <p className="result-count" aria-live="polite">{visible.length} {t('/ 24명')}</p>
    {visible.length?<div className="member-grid">{visible.map(member=><MemberCard key={member.id} member={member}/>)}</div>:<Empty>{t('해당하는 멤버가 없어요')}</Empty>}
  </div>
}

function Profile({member}:{member:Member}) {
  const stamp=useKstMinute()
  const next=upcoming186(useFeed('latest').value.events,stamp).filter(e=>e.members.includes(member.id)).slice(0,7)
  const memberDims=dimensions.filter(dim=>dim.members.includes(member.id))
  const rep=dimensionIndex.get(member.representative)
  return <div className="member-tab-body">
    {next.length>0&&<div className="nextMember121"><small>UP NEXT {member.id}</small>{next.map(x=><a key={x.id} className="minor-date" href={href('archive','schedule',{date:x.date,event:x.id})}><span>{x.date} {x.time&&!x.localDate?x.time+' KST':''}</span><strong>{activityTitle(x)}</strong></a>)}</div>}
    <dl className="profile-details">
      <div><dt>{t('S넘버 · 합류 순서')}</dt><dd>{member.id} {member.index}{t('번째')}</dd></div>
      <div><dt>{t('본명')}</dt><dd>{memberFullName(member)}{memberFullName(member)!==member.fullNameEn && <small>{member.fullNameEn}</small>}</dd></div>
      <div><dt>{t('공개일')}</dt><dd><External href={member.revealSource}>{dateText(member.reveal)}</External></dd></div>
      <div><dt>{t('생일')}</dt><dd>{dateText(member.birth)}</dd></div>
      <div><dt>{t('대표 디멘션')}</dt><dd>{rep && <a className="text-link" href={href('archive','dimensions',{dimension:rep.id})}>{recordText(rep.title)}</a>}</dd></div>
      <div><dt>{t('시그니처 컬러')}</dt><dd><i className="color-swatch" style={{background:member.color}} aria-hidden/>{member.colorName}<small>{member.color}</small></dd></div>
    </dl>
    <SectionTitle tag="DIMENSIONS" title={t('참여 디멘션')}/>
    <div className="dimension-links">{memberDims.map(dimension=><TextLink key={dimension.id} href={href('archive','dimensions',{dimension:dimension.id})}>{recordText(dimension.title)}</TextLink>)}</div>
    <div className="inline-actions"><TextLink href={core.officialProfile} external>{t('공식 프로필')}</TextLink><TextLink href={core.colorSource} external>{t('컬러 자료')}</TextLink><TextLink href={member.revealVideo} external>{t('첫 소개 영상')}</TextLink></div>
  </div>
}

function History({member}:{member:Member}) {
  const latest=useFeed('latest')
  const [year,setYear]=useState('all')
  const base=latest.value.events.filter(item=>item.members.includes(member.id))
  const rows=base.filter(item=>year==='all'||item.date.startsWith(year))
  const page=usePagination(rows,`${member.id}:${year}`,16)
  return <div className="member-tab-body"><div className="filters"><Select label={t('연도')} value={year} onChange={setYear} choices={[any,...sortedOptions(base.map(item=>item.date.slice(0,4)),'desc')]}/></div>
    <p className="feed-note">{t('그룹·유닛 일정은 해당 활동의 발표 기록')}</p><FeedNote fallback={latest.status==='fallback'}/>
    <div ref={page.section} className="activity-list">{page.rows.map(item=><ActivityLine key={item.id} item={item}/>)}</div>
    {!rows.length&&<Empty>{t('해당 연도의 활동 기록이 없어요')}</Empty>}<Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
  </div>
}

const MemberVideos=lazy(()=>import('./MemberVideos'))
const PhotoAlbums=lazy(()=>import('./PhotoAlbums'))
const MemberPosts=lazy(()=>import('./MemberPosts'))
const galleryModes=['photos','x','instagram','room','albums','videos','fan'] as const
type GalleryMode=typeof galleryModes[number]
function Gallery({member,mode}:{member:Member;mode:GalleryMode}) {
  const select=(next:GalleryMode)=>{
    window.location.hash=href('members',member.id,next==='photos'?undefined:{source:next},'gallery')
  }
  return <div className="member-tab-body member-gallery190">
    <Tabs label={t('갤러리 자료')} value={mode==='fan'?'videos':mode} onChange={select}
      choices={[['photos',t('사진')],['x',t('공식 X')],['room','COSMO Room'],['instagram',t('공식 인스타그램')],['albums',t('공식 포토앨범')],['videos',t('영상')]]}/>
    <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}>
      {mode==='albums'?<PhotoAlbums member={member}/>:mode==='instagram'?<MemberPosts key={member.id} member={member}/>:
        mode==='videos'||mode==='fan'?<MemberVideos key={mode} member={member} fan={mode==='fan'}/>:
        <MemberPhotos key={mode} member={member} channel={mode}/>}
    </Suspense>
  </div>
}
function MemberCollection({member}:{member:Member}) {
  const lists=releases.filter(release=>release.members.includes(member.id))
  const feed=useFeed('archive')
  const [selected,setSelected]=useState<Objekt|null>(null)
  const cards=feed.value.objekts.filter(item=>item.members.includes(member.id))
  return <div className="member-tab-body"><SectionTitle tag="OBJEKT" title={t('{0}점',formatted(cards.length))}><TextLink href={href('objekt','catalog',{member:member.id})}>{t('전체 도감')}</TextLink></SectionTitle>
    <div className="objekt-grid compact">{cards.slice(0,4).map(item=><ObjektCard key={item.id} item={item} open={()=>setSelected(item)}/>)}</div>
    {!cards.length&&<Empty>{t('등록된 Objekt가 없어요')}</Empty>}
    <SectionTitle tag="DISCOGRAPHY" title={t('참여 앨범 · 음원')}/><ReleaseList list={lists}/>
    {selected && <ObjektModal item={selected} onClose={()=>setSelected(null)}/>}
  </div>
}
function MemberDna({member}:{member:Member}) {
  const today=useToday()
  const count=dimensions.filter(item=>item.members.includes(member.id)&&item.kind==='dimension').length
  const registered=releases.filter(release=>!release.upcoming&&release.date<=today)
  const years=sortedOptions(registered.map(r=>r.date.slice(0,4))).map(([year])=>({label:year,count:registered.filter(release=>release.date.startsWith(year)&&release.members.includes(member.id)).length}))
  const membership=dimensions.filter(item=>item.members.includes(member.id))
  return <div className="member-tab-body"><div className="statistics-grid">
    <section className="stat-panel"><Eyebrow>DIMENSION PROFILE</Eyebrow><h2>{t('참여 기록')}</h2><dl className="stats-list"><div><dt>{t('유닛 디멘션')}</dt><dd>{count}</dd></div><div><dt>{t('앨범 · 음원 참여')}</dt><dd>{registered.filter(release=>release.members.includes(member.id)).length}</dd></div></dl>
      <p className="feed-note">{t('유닛 디멘션과 수록된 발매 기록을 기준으로 집계')}</p></section>
    <section className="stat-panel"><Eyebrow>BY YEAR</Eyebrow><h2>{t('연도별 참여 발매')}</h2><Bars data={years} label={t('연도별 발매 참여 횟수')}/></section></div>
    <div className="dimension-links">{membership.map(dim=><TextLink href={href('archive','dimensions',{dimension:dim.id})} key={dim.id}>{recordText(dim.title)}</TextLink>)}</div>
  </div>
}

function MemberPage({member,tab,mode}:{member:Member;tab:string;mode:GalleryMode}) {
  const wav=useWav()
  const starred=wav.favorites.includes(member.id)
  return <div className="wrap page member-detail" style={{"--signature":member.color} as React.CSSProperties}>
    <div className="member-top"><a href={href('members')} className="text-link">{t('멤버 목록')}</a><Select label={t('멤버 변경')} value={member.id} onChange={id=>{window.location.hash=href('members',id,mode==='photos'?undefined:{source:mode},tab)}} choices={optionsForMembers()}/></div>
    <div className="member-masthead" style={{borderColor:member.room.accent}}>
      <div className="profile-print"><MemberPortrait member={member} high/><PortraitCredit member={member}/></div>
      <div className="member-identity"><Eyebrow>{member.id} {member.feature?.label || 'MEMBER ARCHIVE'}</Eyebrow><h1 tabIndex={-1}>{getLocale()==='ja'?member.ja:member.en}</h1><p>{memberFullName(member)}{getLocale()==='ko'&&<span>{member.ja}</span>}</p><div className="inline-actions">
        <button type="button" className="button outline" aria-pressed={starred} onClick={()=>toggleFavorite(member.id)}><Heart size={17} aria-hidden fill={starred?'currentColor':'none'}/>{starred?t('최애 등록됨'):t('최애 등록')}</button>
        <a href={href('exhibition',member.id)} className="button primary">{wording(member.room.title)}</a></div>
        <div className="inline-actions"><TextLink href={href('home','os',{member:member.id},'desk')}>WAV OS</TextLink><TextLink href={href('members',member.id,{source:'x'},'gallery')}>{t('공식 X')}</TextLink><TextLink href={href('members',member.id,{source:'room'},'gallery')}>COSMO Room</TextLink><TextLink href={href('members',member.id,{source:'fan'},'gallery')}>{t('팬 직캠')}</TextLink>
        {member.feature && <TextLink href={member.feature.url} external>{t('기존 아카이브 원문')}</TextLink>}</div>
      </div>
    </div>
    <nav className="tabs route-tabs" aria-label={t('멤버 상세 페이지')}>{memberTabs.map(([id,label])=><a key={id} aria-current={id===tab?'page':undefined} href={href('members',member.id,undefined,id)}>{t(label)}</a>)}</nav>
    {tab==='profile'?<><Journal member={member}/><Profile member={member}/></>:tab==='history'?<History member={member}/>:tab==='gallery'?<Gallery member={member} mode={mode}/>:tab==='objekt'?<MemberCollection member={member}/>:<MemberDna member={member}/>}
  </div>
}
export default function Members({route}:{route:IntranetRoute}) {
  const member=memberIndex.get(route.part?.toUpperCase() as MemberId)
  const tab=memberTabs.some(([id])=>id===route.detail)?route.detail!:'profile'
  const mode=tab==='gallery'?galleryModes.find(v=>v===route.query.get('source')):undefined
  return member?<MemberPage key={member.id} member={member} tab={tab} mode={mode??'photos'}/>:<Directory/>
}

addCaptions({
  '프로필':['Profile','プロフィール'],
  '활동 연대기':['Timeline','活動年表'],
  '사진 영상':['Photos and videos','写真と映像'],
  'Objekt 디스코그래피':['Objekt discography','Objekt ディスコグラフィー'],
  '갤러리 자료':['Gallery sources','ギャラリーの種類'],
  "서연이부터 지연이까지, 보고 싶은 멤버를 골라보세요": [
    "From SeoYeon to JiYeon, pick a member to catch up with",
    "ソヨンからジヨンまで、会いたいメンバーを選んでください", "서연이부터 지연이까지, 오늘은 누가 보고 싶어요?"
  ]
})
