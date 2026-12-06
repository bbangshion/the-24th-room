import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { dateText,useToday } from '../../app/dates'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { toggleFavorite, useWav } from '../../app/wavState'
import { ActivityLine, MemberCard, MemberPortrait, ObjektCard, ObjektModal, PhotoCard, PhotoModal, PortraitCredit, VideoCard, VideoModal } from '../../components/Cards'
import { Bars, ReleaseList } from '../../components/Statistics'
import { Empty, External, Eyebrow, FeedNote, Heading, Pagination, SectionTitle, Select, Tabs, TextLink, TextSearch, formatted, usePagination } from '../../components/ui'
import { columns, core, dimensionIndex, dimensions, memberIndex, memberOptions, members, releases, studioMembers } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { Member, MemberId, Objekt, Photo, Video } from '../../data/model'
import { matchWords, searchText, sortedOptions } from '../../data/search'

const memberTabs=[['profile','프로필'],['history','활동 연대기'],['gallery','사진 · 영상'],['objekt','Objekt · 디스코그래피'],['dna','DNA']] as const
const any = ['all','전체'] as const
function Directory() {
  const [q,setQ]=useState('')
  const search=useDeferredValue(q)
  const [filter,setFilter]=useState('all')
  const filters=[any,...columns.map(item=>[item.id,item.title] as const),['studio','개인 아카이브 4인'] as const]
  const visible=members.filter(m=>matchWords(searchText(`${m.id} S${m.index} ${m.ko} ${m.en} ${m.ja} ${m.fullName} ${m.fullNameEn}`),search)&&
    (filter==='all'||(filter==='studio'?!!m.feature:m.representative===filter)))
  return <div className="wrap page">
    <Heading tag="MEMBER ARCHIVES" title="Members" description="S01부터 S24까지 · 프로필과 디멘션, 사진과 영상"/>
    <div className="feature-archives" aria-label="멤버 개인 아카이브">{studioMembers.map(member=><a href={href('members',member.id)} key={member.id}>
      <MemberPortrait member={member}/><div><Eyebrow>{member.feature?.label}</Eyebrow><strong>{member.ko}</strong><span>{member.id} · {member.en}</span></div><ArrowRight size={18} aria-hidden/>
    </a>)}</div>
    <div className="filters"><TextSearch label="멤버 검색" value={q} onChange={setQ} placeholder="이름, 영문명 또는 S넘버"/><Select label="멤버 바로가기" value="" onChange={id=>{if(id)window.location.hash=href('members',id)}} choices={[["","멤버 선택"],...memberOptions]}/></div>
    <Tabs label="디멘션으로 멤버 필터" value={filter} onChange={setFilter} choices={filters}/>
    <p className="result-count" aria-live="polite">{visible.length} / 24명</p>
    {visible.length?<div className="member-grid">{visible.map(member=><MemberCard key={member.id} member={member}/>)}</div>:<Empty>해당하는 멤버가 없어요</Empty>}
  </div>
}

function Profile({member}:{member:Member}) {
  const memberDims=dimensions.filter(dim=>dim.members.includes(member.id))
  const rep=dimensionIndex.get(member.representative)
  return <div className="member-tab-body">
    <dl className="profile-details">
      <div><dt>S넘버 · 합류 순서</dt><dd>{member.id} · {member.index}번째</dd></div>
      <div><dt>본명</dt><dd>{member.fullName}<small>{member.fullNameEn}</small></dd></div>
      <div><dt>공개일</dt><dd><External href={member.revealSource}>{dateText(member.reveal)}</External></dd></div>
      <div><dt>생일</dt><dd>{dateText(member.birth)}</dd></div>
      <div><dt>대표 디멘션</dt><dd>{rep && <a className="text-link" href={href('archive','dimensions',{dimension:rep.id})}>{rep.title}<ArrowRight size={15} aria-hidden/></a>}</dd></div>
      <div><dt>시그니처 컬러</dt><dd><i className="color-swatch" style={{background:member.color}} aria-hidden/>{member.colorName}<small>{member.color}</small></dd></div>
    </dl>
    <SectionTitle tag="DIMENSIONS" title="참여 디멘션"/>
    <div className="dimension-links">{memberDims.map(dimension=><TextLink key={dimension.id} href={href('archive','dimensions',{dimension:dimension.id})}>{dimension.title}</TextLink>)}</div>
    <div className="inline-actions"><TextLink href={core.officialProfile} external>공식 프로필</TextLink><TextLink href={core.colorSource} external>컬러 자료</TextLink><TextLink href={member.revealVideo} external>첫 소개 영상</TextLink></div>
  </div>
}

function History({member}:{member:Member}) {
  const latest=useFeed('latest')
  const [year,setYear]=useState('all')
  const base=latest.value.events.filter(item=>item.members.includes(member.id))
  const rows=base.filter(item=>year==='all'||item.date.startsWith(year))
  const page=usePagination(rows,`${member.id}:${year}`,16)
  return <div className="member-tab-body"><div className="filters"><Select label="연도" value={year} onChange={setYear} choices={[any,...sortedOptions(base.map(item=>item.date.slice(0,4)),'desc')]}/></div>
    <p className="feed-note">그룹·유닛 일정은 해당 활동의 발표 기록</p><FeedNote fallback={latest.status==='fallback'}/>
    <div ref={page.section} className="activity-list">{page.rows.map(item=><ActivityLine key={item.id} item={item}/>)}</div>
    {!rows.length&&<Empty>해당 연도의 활동 기록이 없어요</Empty>}<Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
  </div>
}

function Gallery({member}:{member:Member}) {
  const [mode,setMode]=useState<'photos'|'videos'>('photos')
  return <div className="member-tab-body"><Tabs label="갤러리 자료" value={mode} onChange={setMode} choices={[["photos","사진"],["videos","영상"]]}/>
    {mode==='photos'?<MemberPhotos member={member}/>:<MemberVideos member={member}/>}
  </div>
}
function MemberPhotos({member}:{member:Member}) {
  const feed=useFeed('archive')
  const [era,setEra]=useState('all')
  const [sort,setSort]=useState('newest')
  const [selected,setSelected]=useState<Photo|null>(null)
  const base=useMemo(()=>feed.value.photos.filter(item=>item.members.includes(member.id)),[feed.value,member.id])
  const catalogue=base.filter(photo=>era==='all'||photo.era===era)
  const items=[...catalogue].sort((a,b)=>{
    const ad=a.date||a.year,bd=b.date||b.year
    if (!ad) return bd?1:0
    if (!bd) return -1
    return (sort==='newest'?1:-1)*bd.localeCompare(ad)
  })
  const pages=usePagination(items,`${member.id}:${era}:${sort}`,18)
  return <><div className="filters"><Select label="활동기" value={era} onChange={setEra} choices={[any,...sortedOptions(base.map(item=>item.era))]}/><Select label="정렬" value={sort} onChange={setSort} choices={[["newest","최신순"],["oldest","오래된 순"]]}/></div>
    <FeedNote fallback={feed.status==='fallback'}/><p className="result-count" aria-live="polite">{formatted(items.length)}점</p>
    <div className="media-grid portrait-grid" ref={pages.section}>{pages.rows.map(photo=><PhotoCard photo={photo} key={photo.id} open={()=>setSelected(photo)}/>)}</div>
    {!items.length&&<Empty>해당 활동기의 사진이 없어요</Empty>}<Pagination page={pages.page} size={pages.size} total={items.length} change={pages.move}/>
    {selected && <PhotoModal photo={selected} onClose={()=>setSelected(null)}/>}
  </>
}
function MemberVideos({member}:{member:Member}) {
  const feed=useFeed('videos')
  const [kind,setKind]=useState('all')
  const [era,setEra]=useState('all')
  const [references,setReferences]=useState(false)
  const [selected,setSelected]=useState<Video|null>(null)
  const base=useMemo(()=>feed.value.items.filter(item=>item.members.includes(member.id)||(references&&item.tagged?.includes(member.id))),[feed.value,member.id,references])
  const items=base.filter(video=>(kind==='all'||video.kind===kind)&&(era==='all'||video.era===era))
  const pages=usePagination(items,`${member.id}:${era}:${kind}:${references?1:0}`,15)
  return <><div className="filters"><Select label="영상 분류" value={kind} onChange={setKind} choices={[any,['signal','SIGNAL'],['stage','무대'],['fancam','직캠'],['official','공식 콘텐츠'],['fan','팬 콘텐츠']]}/>
    <Select label="활동기" value={era} onChange={setEra} choices={[any,...sortedOptions(base.map(item=>item.era))]}/>
    {member.feature&&<label className="check-field"><input type="checkbox" checked={references} onChange={event=>setReferences(event.target.checked)}/>기존 아카이브의 출연 미확인 자료 포함</label>}</div>
    <FeedNote fallback={feed.status==='fallback'}/><p className="result-count" aria-live="polite">{formatted(items.length)}개</p>
    <div className="media-grid" ref={pages.section}>{pages.rows.map(video=><VideoCard video={video} key={video.id} open={()=>setSelected(video)}/>)}</div>
    {!items.length&&<Empty>해당 조건에 맞는 영상이 없어요</Empty>}<Pagination page={pages.page} size={pages.size} total={items.length} change={pages.move}/>
    {selected && <VideoModal video={selected} onClose={()=>setSelected(null)}/>}
  </>
}
function MemberCollection({member}:{member:Member}) {
  const lists=releases.filter(release=>release.members.includes(member.id))
  const feed=useFeed('archive')
  const [selected,setSelected]=useState<Objekt|null>(null)
  const cards=feed.value.objekts.filter(item=>item.members.includes(member.id))
  return <div className="member-tab-body"><SectionTitle tag="OBJEKT" title={`${formatted(cards.length)}점`}><TextLink href={href('objekt','catalog',{member:member.id})}>전체 도감</TextLink></SectionTitle>
    <div className="objekt-grid compact">{cards.slice(0,4).map(item=><ObjektCard key={item.id} item={item} open={()=>setSelected(item)}/>)}</div>
    {!cards.length&&<Empty>등록된 Objekt가 없어요</Empty>}
    <SectionTitle tag="DISCOGRAPHY" title="참여 앨범 · 음원"/><ReleaseList list={lists}/>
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
    <section className="stat-panel"><Eyebrow>DIMENSION PROFILE</Eyebrow><h2>참여 기록</h2><dl className="stats-list"><div><dt>유닛 디멘션</dt><dd>{count}</dd></div><div><dt>앨범 · 음원 참여</dt><dd>{registered.filter(release=>release.members.includes(member.id)).length}</dd></div></dl>
      <p className="feed-note">유닛 디멘션과 수록된 발매 기록을 기준으로 집계</p></section>
    <section className="stat-panel"><Eyebrow>BY YEAR</Eyebrow><h2>연도별 참여 발매</h2><Bars data={years} label="연도별 발매 참여 횟수"/></section></div>
    <div className="dimension-links">{membership.map(dim=><TextLink href={href('archive','dimensions',{dimension:dim.id})} key={dim.id}>{dim.title}</TextLink>)}</div>
  </div>
}

function MemberPage({member,tab}:{member:Member;tab:string}) {
  const wav=useWav()
  const starred=wav.favorites.includes(member.id)
  return <div className="wrap page member-detail">
    <div className="member-top"><a href={href('members')} className="text-link"><ArrowLeft size={17} aria-hidden/>멤버 목록</a><Select label="멤버 변경" value={member.id} onChange={id=>{window.location.hash=href('members',id,undefined,tab)}} choices={memberOptions}/></div>
    <div className="member-masthead" style={{borderColor:member.room.accent}}>
      <div className="profile-print"><MemberPortrait member={member} high/><PortraitCredit member={member}/></div>
      <div className="member-identity"><Eyebrow>{member.id} · {member.feature?.label || 'MEMBER ARCHIVE'}</Eyebrow><h1 tabIndex={-1}>{member.en}</h1><p>{member.ko} <span>{member.ja}</span></p><div className="inline-actions">
        <button type="button" className="button outline" aria-pressed={starred} onClick={()=>toggleFavorite(member.id)}><Heart size={17} aria-hidden fill={starred?'currentColor':'none'}/>{starred?'최애 등록됨':'최애 등록'}</button>
        <a href={href('exhibition',member.id)} className="button primary">{member.room.title}<ArrowRight aria-hidden size={17}/></a></div>
        {member.feature && <TextLink href={member.feature.url} external>기존 아카이브 원문</TextLink>}
      </div>
    </div>
    <nav className="tabs route-tabs" aria-label="멤버 상세 페이지">{memberTabs.map(([id,label])=><a key={id} aria-current={id===tab?'page':undefined} href={href('members',member.id,undefined,id)}>{label}</a>)}</nav>
    {tab==='profile'?<Profile member={member}/>:tab==='history'?<History member={member}/>:tab==='gallery'?<Gallery member={member}/>:tab==='objekt'?<MemberCollection member={member}/>:<MemberDna member={member}/>}
  </div>
}
export default function Members({route}:{route:IntranetRoute}) {
  const member=memberIndex.get(route.part?.toUpperCase() as MemberId)
  const tab=memberTabs.some(([id])=>id===route.detail)?route.detail!:'profile'
  return member?<MemberPage key={member.id} member={member} tab={tab}/>:<Directory/>
}
