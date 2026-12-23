import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {ArrowUpRight,ArrowLeft,Radio,Library,GalleryVerticalEnd,Orbit} from 'lucide-react'
import {href,type IntranetRoute} from '../../app/routes'
import {useWav} from '../../app/wavState'
import {kstDay} from '../../app/dates'
import {memberIndex,members} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {L,link,portrait,read,write} from './common'
import Desk from './Desk'
import './os.css'
const Signals=lazy(()=>import('./Signals'))
const LibraryView=lazy(()=>import('./LibraryView'))
const Finder=lazy(()=>import('./Finder'))
const Scene=lazy(()=>import('./Scene'))
const Studio=lazy(()=>import('./Studio'))
const Lens=lazy(()=>import('./Lens'))
const Gallery=lazy(()=>import('./Gallery'))
const Connect=lazy(()=>import('./Connect'))
const getGroups=()=>[
  {icon:Radio,name:L('지금','Live','ライブ'),items:[
    ['pulse',L('뮤비 랭킹과 추이','MV charts','MVランキング')],
    ['chain',L('온체인 관측','On-chain activity','オンチェーン活動')],
    ['channel',L('멤버 채널','Member TV','メンバーTV')],
    ['daily',L('오늘의 WAV 투표 게시판','Daily poll & board','今日の投票・掲示板')]]},
  {icon:Library,name:L('발견','Discover','探す'),items:[
    ['find',L('AI 큐레이터','AI curator','AIキュレーター')],
    ['time',L('타임머신','Time machine','タイムマシン')],
    ['concerts',L('공연 기록','Concerts','公演記録')],
    ['scenes',L('장면과 자막','Scenes & subtitles','シーン・字幕')],
    ['lens',L('이미지 역검색','Image search','画像検索')]]},
  {icon:GalleryVerticalEnd,name:L('전시','Gallery','展示'),items:[
    ['gallery',L('3D 전시관','3D gallery','3D展示室')],
    ['build',L('나의 전시 만들기','Exhibit builder','展示を作る')],
    ['ar',L('AR Objekt 뷰어','Objekt in AR','Objekt AR')]]},
  {icon:Orbit,name:'MY WAV',items:[
    ['passport',L('WAV 패스포트','WAV passport','WAVパスポート')],
    ['trade',L('Objekt 교환 매칭','Trade matching','交換マッチング')],
    ['account',L('계정 동기화','Account sync','アカウント同期')]]}
]
export default function Workspace({route}:{route:IntranetRoute}){
  const wav=useWav()
  const groups=getGroups()
  const view=route.detail??'desk'
  const tool=groups.flatMap(g=>g.items).find(([key])=>key===view)
  const id=[route.query.get('member'),read('focus',''),wav.favorites[0],'S01'].find(x=>x&&memberIndex.has(x as MemberId)) as MemberId
  const person=memberIndex.get(id)!
  useEffect(()=>{
    const page=header.current?.closest('main')
    if(!page)return
    page.style.setProperty('--os-tone',person.color)
    return ()=>{page.style.removeProperty('--os-tone')}
  },[person.color])
  const nav=useRef<HTMLElement>(null)
  const header=useRef<HTMLHeadingElement>(null)
  const [menu,toggle]=useState(false)
  useEffect(()=>{
    toggle(false)
    if(view==='desk'){
      write('focus',id)
      const strip=document.querySelector<HTMLElement>('.osStrip')
      const current=strip?.querySelector<HTMLElement>('[aria-current]')
      if(strip&&current)strip.scrollLeft+=current.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-current.clientWidth)/2
    }
    const h=header.current
    if(h&&location.hash.startsWith('#/home/os')){h.focus({preventScroll:true});if(h.getBoundingClientRect().top<0)h.scrollIntoView({block:'start'})}
  },[view,id])
  const url=(dest:string)=>link(dest,{member:id})
  const title=tool?.[1]??'WAV OS'
  return <div className="wrap os">
    <div className="osHead">
      <div><a className="osTiny" href={url('desk')}>{tool?<>WAV OS</>:<><span className="osDesktop">THE 24TH PLATFORM &nbsp; / &nbsp;</span> {kstDay()} KST</>}</a>
        <h1 ref={header} tabIndex={-1}>{title}</h1></div>
      <div className="osOptions">{!tool&&<button className="osBtn" onClick={()=>{nav.current?.scrollIntoView({block:"start"});nav.current?.querySelector("a")?.focus({preventScroll:true})}}>{L('도구','Tools','ツール')}</button>}{tool&&<button className="osBtn" aria-expanded={menu} onClick={()=>toggle(!menu)}>{L('도구','Tools','ツール')}</button>}
        <a className="osIdentity" href={href('members',id)}><img src={portrait(id)} alt=""/><span>{id}<br/>{memberName(person)}</span></a></div>
    </div>
    {!tool&&<div className="osStrip" aria-label={L('24명 개인 아카이브','24 member archives','全24人のアーカイブ')}>
      {members.map(m=><a href={link('desk',{member:m.id})} key={m.id} aria-current={m.id===id?'page':undefined} title={memberName(m)}><img src={portrait(m.id)} alt={memberName(m)}/>{m.id}</a>)}
    </div>}
    {!tool&&<Desk member={person}/>}
    {(!tool||menu)&&<nav ref={nav} className="osGrid osLauncher" aria-label="WAV OS">
      {groups.map(g=><article className="osPanel" key={g.name}>
        <h2><g.icon size={18}/>{g.name}</h2>{g.items.map(([key,name])=><a key={key} aria-current={view===key?'page':undefined} href={url(key)}>{name}</a>)}
      </article>)}
    </nav>}
    <Suspense fallback={<p role="status">{L('불러오는 중','Loading','読み込み中')}</p>}>
      <div key={view+id+route.query.toString()}>
        {['chain','pulse'].includes(view)&&<Signals chain={view==='chain'}/>}
        {['channel','time','concerts'].includes(view)&&<LibraryView view={view} member={id} query={route.query}/>}
        {view==='find'&&<Finder/>}
        {view==='scenes'&&<Scene initial={route.query.get('film')||''}/>}
        {view==='lens'&&<Lens/>}
        {['build','passport'].includes(view)&&<Studio passport={view==='passport'} query={route.query}/>}
        {['ar','gallery'].includes(view)&&<Gallery ar={view==='ar'} member={id} query={route.query}/>}
        {['daily','account','trade'].includes(view)&&<Connect mode={view} member={id}/>}
      </div>
    </Suspense>
  </div>
}
