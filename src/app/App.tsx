import { ArrowUpRight, Menu, Moon, Search, Sun } from 'lucide-react'
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useScrollReveal } from './useScrollReveal'
import { navigation } from './navigation'
import { href, useRoute } from './routes'
import type { IntranetRoute, Section } from './routes'
import { setTheme, useStorageError, useWav } from './wavState'
import { asset } from '../data/DataSyncService'
import { External, Modal, TextSearch } from '../components/ui'
import { LastUpdated, MobileNavigation, ScrollProgress } from '../components/PlatformStatus'
import Home from '../features/home/Home'

const views = {
  home: Home,
  exhibition: lazy(() => import('../features/exhibition/Exhibition')),
  members: lazy(() => import('../features/members/Members')),
  archive: lazy(() => import('../features/archive/Archive')),
  objekt: lazy(() => import('../features/objekt/Objekt')),
  media: lazy(() => import('../features/media/Media')),
  lab: lazy(() => import('../features/lab/Lab')),
  my: lazy(() => import('../features/my/MyWav')),
}
class ViewBoundary extends Component<{ children:ReactNode },{ error:boolean }> {
  state={error:false}
  static getDerivedStateFromError() { return {error:true} }
  componentDidCatch(error: Error, info: ErrorInfo) { if (import.meta.env.DEV) console.error(error,info.componentStack) }
  render() {
    if (!this.state.error) return this.props.children
    return <div className="wrap page"><h1 tabIndex={-1}>페이지를 불러올 수 없어요</h1><div className="inline-actions">
      <button type="button" className="button outline" onClick={()=>window.location.reload()}>다시 불러오기</button><a href={href('home')} className="text-link">홈으로</a>
    </div></div>
  }
}
function Wordmark() {
  return <a href={href('home')} className="wordmark" aria-label="THE 24TH ROOM 홈">
    <span aria-hidden>24</span><strong>THE 24TH<br/>ROOM</strong>
  </a>
}
function Header({ section }: {section:Section}) {
  const {theme}=useWav()
  const [modal,setModal]=useState<'menu'|'search'|null>(null)
  const [query,setQuery]=useState('')
  const next=theme==='dark'?'light':'dark'
  const themeLabel=theme==='dark'?'라이트 모드':'다크 모드'
  const ThemeIcon=theme==='dark'?Sun:Moon
  const go=(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    window.location.hash=href('archive','search',query.trim()?{q:query.trim()}:undefined)
    setModal(null)
  }
  return <header className="site-header"><ScrollProgress/><div className="header-inner wrap">
    <Wordmark />
    <nav aria-label="주 메뉴" className="header-nav">{navigation.map(item=><a key={item.id} aria-current={item.id===section?'page':undefined} href={href(item.id)}>{item.label}</a>)}</nav>
    <div className="header-actions">
      <button type="button" className="icon-button" aria-label="통합 검색 열기" title="통합 검색" onClick={()=>setModal('search')}><Search size={18} aria-hidden/></button>
      <button type="button" className="icon-button" aria-label={themeLabel} title={themeLabel} onClick={()=>setTheme(next)}><ThemeIcon size={18} aria-hidden/></button>
      <button type="button" className="icon-button menu-toggle" aria-label="메뉴 열기" onClick={()=>setModal('menu')}><Menu size={21} aria-hidden/></button>
    </div>
  </div><div className="header-edition wrap"><LastUpdated/></div>
  {modal==='search' && <Modal label="WAV ARCHIVE 검색" onClose={()=>setModal(null)}><form onSubmit={go} className="global-search"><TextSearch label="멤버 · 디멘션 · 제목" value={query} onChange={setQuery}/><button type="submit" className="button primary">아카이브 검색</button></form></Modal>}
  {modal==='menu' && <Modal label="전체 메뉴" onClose={()=>setModal(null)}><nav className="menu-list" aria-label="전체 메뉴">
    {navigation.map(item=><a key={item.id} href={href(item.id)} onClick={()=>setModal(null)} aria-current={item.id===section?'page':undefined}><item.icon size={21} aria-hidden/><div><strong>{item.label}</strong><span>{item.korean}</span></div><ArrowUpRight size={16} aria-hidden/></a>)}
  </nav></Modal>}
  </header>
}
function Footer() {
  return <footer className="site-footer"><div className="wrap footer-inner"><Wordmark/><div className="footer-text"><p>tripleS 비공식 팬 아카이브</p><LastUpdated/></div><div className="footer-links">
    <External className="text-link" href="https://www.instagram.com/bbangshion/">CREATED BY @bbangshion</External><a className="text-link" href={href('archive','sources')}>자료 출처</a>
  </div></div></footer>
}
export default function App() {
  const current=useRoute()
  const {theme}=useWav()
  const storageError=useStorageError()
  const previous=useRef<IntranetRoute|null>(null)
  const main=useRef<HTMLElement>(null)
  useScrollReveal(main)
  const Page=views[current.section]
  useEffect(()=>{
    document.documentElement.dataset.theme=theme
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#0E0E10':'#F7F4EE')
  },[theme])
  useEffect(()=>{
    const old=previous.current
    previous.current=current
    if (current.legacy) { window.location.replace(`${asset('museum/index.html')}#/${current.legacy}`); return }
    document.title=`${current.section==='home'?'tripleS Fan Archive':navigation.find(item=>item.id===current.section)?.label} | THE 24TH ROOM`
    if (old && (old.section!==current.section || old.part!==current.part)) {
      window.scrollTo({top:0,behavior:'instant'})
      document.getElementById('main-content')?.focus({preventScroll:true})
    }
  },[current.section,current.part,current.legacy,current.query.toString()])
  return <><a className="skip-link" href="#main-content" onClick={event=>{event.preventDefault();document.getElementById('main-content')?.focus();}}>본문으로 이동</a>
    <Header section={current.section}/>
    {storageError && <p className="persist-note" role="status">브라우저 저장 공간에 접근할 수 없어 변경 사항을 이 탭에만 보관 중</p>}
    <main id="main-content" tabIndex={-1} ref={main}>
      {current.missing && <p className="wrap feed-note" role="status">요청한 주소를 찾을 수 없어 홈을 열었어요</p>}
      <ViewBoundary key={current.section}><Suspense fallback={<div className="wrap page page-loading" role="status">기록을 불러오는 중</div>}><Page route={current}/></Suspense></ViewBoundary>
    </main>
    <Footer/><MobileNavigation section={current.section}/>
  </>
}
