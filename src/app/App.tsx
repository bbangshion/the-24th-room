import {Credits183} from '../components/Sources183'
import {readRoute} from './routes'
import { Menu, Moon, Music2, Search, Sun } from 'lucide-react'
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useScrollReveal } from './useScrollReveal'
import { navigation } from './navigation'
import { href, useRoute } from './routes'
import type { IntranetRoute, Section } from './routes'
import { setTheme, useStorageError, useWav } from './wavState'
import { asset } from '../data/DataSyncService'
import { External, Modal, styleVar } from '../components/ui'
import { HausDoor, LastUpdated, MobileNavigation, ScrollProgress } from '../components/PlatformStatus'
import '../i18n/v7-nav'
import { locales, setLocale, useLanguageError, useLocale, t } from '../i18n/locale'
import { memberIndex } from '../data/catalog'
import type { MemberId } from '../data/model'
import { EditorialAudioProvider, useEditorialAudio } from '../features/audio/EditorialAudioPlayer'

const DeskBar=lazy(()=>import('../features/desktop/Bar'))
const Haus=lazy(()=>import('../features/haus/Haus'))
const SectionIndex=lazy(()=>import('./SectionIndex'))
const CommandPalette=lazy(()=>import('../features/command/CommandPalette'))

const views = {
  home: lazy(() => import('../features/home/Home')),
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
    return <div className="wrap page"><h1 tabIndex={-1}>{t('페이지를 불러올 수 없어요')}</h1><div className="inline-actions">
      <button type="button" className="button outline" onClick={()=>window.location.reload()}>{t('다시 불러오기')}</button><a href={href('home')} className="text-link">{t('홈으로')}</a>
    </div></div>
  }
}
function Wordmark() {
  return <a href={href('home')} className="wordmark" aria-label={t('THE 24TH PLATFORM 홈')}>
    <img className="brand-seal" src={asset('media/haus/mark.webp')} width={26} height={42} alt=""/>
    <strong>THE 24TH<br/>PLATFORM</strong>
  </a>
}
function Header({ section, landing }: {section:Section;landing:boolean}) {
  const {theme}=useWav()
  const audio=useEditorialAudio()
  const [modal,setModal]=useState<'menu'|'search'|null>(null)
  const menuButton=useRef<HTMLButtonElement>(null)
  const locale=useLocale()
  const next=theme==='dark'?'light':'dark'
  const themeLabel=theme==='dark'?t('라이트 모드'):t('다크 모드')
  const ThemeIcon=theme==='dark'?Sun:Moon
  useEffect(()=>{
    const shortcut=(event:KeyboardEvent)=>{
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase()!=='k' || event.altKey || event.isComposing) return
      event.preventDefault()
      setModal(value=>value==='search'?null:'search')
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  const languages=<div className="language-switch" role="group" aria-label={t('표시 언어')}>{locales.map(lang=>
        <button key={lang} type="button" aria-pressed={locale===lang} aria-label={({ko:'한국어',en:'English',ja:'日本語'})[lang]} onClick={()=>setLocale(lang)}>{lang.toUpperCase()}</button>)}</div>
  return <header className="site-header"><ScrollProgress/><div className="header-inner wrap">
    {landing?<h1 className="mast206" aria-label="THE 24TH PLATFORM"><Wordmark/></h1>:<Wordmark/>}
    <nav aria-label={t('주 메뉴')} className="header-nav">{navigation.map(item=><a key={item.id} aria-current={item.id===section?'page':undefined} href={href(item.id)}>{locale==='ko'?item.label:t(item.korean)}</a>)}</nav>
    <div className="header-actions">
      <HausDoor desktop/>
      {languages}
      <button type="button" className="icon-button" aria-label={t('통합 검색 열기')} aria-keyshortcuts="Meta+K Control+K" title={t('통합 검색')} onClick={()=>setModal('search')}><Search size={18} aria-hidden/></button>
      <button type="button" className="icon-button" aria-label={themeLabel} title={themeLabel} onClick={()=>setTheme(next)}><ThemeIcon size={18} aria-hidden/></button>
      <button type="button" className="icon-button audio-open-desktop" aria-label={t(audio.panelOpen?'플레이어 숨기기':'음악 플레이어 열기')}
        title={t('음악')} aria-expanded={audio.panelOpen} onClick={event=>audio.panelOpen?audio.hidePanel():audio.openPanel(event.currentTarget)}><Music2 size={18} aria-hidden/></button>
      <button type="button" ref={menuButton} className="icon-button menu-toggle" aria-haspopup="dialog" aria-expanded={modal==='menu'} aria-label={t('메뉴 열기')} onClick={()=>setModal('menu')}><Menu size={21} aria-hidden/></button>
    </div>
  </div><div className="header-edition wrap">
    {(['exhibition','members','objekt','lab'] as Section[]).includes(section)&&<strong className="section206">{navigation.find(item=>item.id===section)?.label}</strong>}
    <Suspense fallback={null}><DeskBar/></Suspense><LastUpdated/></div>
  {modal==='search' && <Suspense fallback={<Modal label={t('통합 검색')} onClose={()=>setModal(null)}><p role="status">{t('기록을 불러오는 중')}</p></Modal>}>
    <CommandPalette close={()=>setModal(null)}/></Suspense>}
  {modal==='menu' && <Modal className="room-index" label={t('전체 메뉴')} onClose={()=>setModal(null)}>
    <ViewBoundary><Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}>
      <SectionIndex section={section} close={()=>setModal(null)}>
        {languages}
        <button type="button" onClick={()=>setTheme(next)}><ThemeIcon size={17} aria-hidden/>{themeLabel}</button>
        <button type="button" className="menu-music" onClick={()=>{
          setModal(null)
          audio.openPanel(menuButton.current)
        }}><Music2 size={17} aria-hidden/>{t('음악')}</button>
      </SectionIndex>
    </Suspense></ViewBoundary>
  </Modal>}
  </header>
}
function Footer() {
  const audio=useEditorialAudio()
  return <footer className="site-footer"><Credits183 bottom/><div className="wrap footer-inner"><Wordmark/><div className="footer-text"><p>{t('한 명의 WAV가 만든 비공식 팬사이트')}</p><LastUpdated/></div><div className="footer-links">
    <External className="text-link" href="https://www.instagram.com/bbangshion/">CREATED BY @bbangshion</External><a className="text-link" href={href('archive','sources')}>{t('자료 출처')}</a>
    <button type="button" className="text-link" aria-expanded={audio.panelOpen}
      onClick={event=>audio.panelOpen?audio.hidePanel():audio.openPanel(event.currentTarget)}><Music2 size={15} aria-hidden/>{t('음악')}</button>
  </div></div></footer>
}
export default function App() {
  const locale=useLocale()
  const languageError=useLanguageError()
  const locationRoute=useRoute()
  const inside=locationRoute.section==='home'&&locationRoute.part==='haus'
  const background=useRef<IntranetRoute|null>(null)
  if(!inside) background.current=locationRoute
  const current=inside?(background.current??readRoute('#/home')):locationRoute
  const {theme}=useWav()
  const storageError=useStorageError()
  const previous=useRef<IntranetRoute|null>(null)
  const main=useRef<HTMLElement>(null)
  useScrollReveal(main)
  useEffect(()=>{
    let active=true
    void import('./activity').then(m=>{if(active)m.visit(current)}).catch(()=>{})
    return ()=>{active=false}
  },[current.section,current.part,current.detail,current.query.toString(),current.legacy,current.missing])
  const selected=['members','exhibition'].includes(current.section)?memberIndex.get(current.part?.toUpperCase() as MemberId):undefined
  const Page=views[current.section]
  const room=current.section==='exhibition' ? memberIndex.get(current.part?.toUpperCase() as MemberId)?.id : undefined
  useEffect(()=>{
    document.documentElement.lang=locale
    const description=t('트리플에스를 좋아하는 한 명의 WAV가 하나씩 모아온 기록입니다')
    document.querySelectorAll<HTMLMetaElement>('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]').forEach(el=>{el.content=description})
    const badge=document.querySelector<HTMLAnchorElement>('a[href^="https://triples.love/p/wav-archive/"]')
    if(badge){
      const url=new URL(badge.href)
      url.searchParams.set('lang',locale)
      badge.href=url.href
      const img=badge.querySelector('img')
      if(img){
        const fallback=()=>{badge.textContent=img.alt}
        img.onerror=fallback
        if(img.complete&&!img.naturalWidth)fallback()
      }
    }
  },[locale])
  useEffect(()=>{
    document.documentElement.dataset.theme=theme
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#0E0E10':'#F7F4EE')
  },[theme])
  useEffect(()=>{
    const old=previous.current
    previous.current=current
    if (current.legacy) { window.location.replace(`${asset('museum/index.html')}?lang=${locale}#/${current.legacy}`); return }
    const navItem=navigation.find(item=>item.id===current.section)
    document.title=current.section==='home' && current.part==='os' ? 'WAV OS | THE 24TH PLATFORM' : current.section==='home' && current.part==='blog' ? t('공식 블로그')+' | THE 24TH PLATFORM' : current.section==='home' ? 'THE 24TH PLATFORM' : `${navItem ? t(navItem.korean) : 'tripleS'} | THE 24TH PLATFORM`
    if (old && (old.section!==current.section || old.part!==current.part)) {
      window.scrollTo({top:0,behavior:'instant'})
      document.getElementById('main-content')?.focus({preventScroll:true})
    }
  },[current.section,current.part,current.legacy,current.query.toString(),locale])
  return <EditorialAudioProvider currentRoom={room}><a className="skip-link" href="#main-content" onClick={event=>{event.preventDefault();document.getElementById('main-content')?.focus();}}>{t('본문으로 이동')}</a>
    <Header section={current.section} landing={current.section==='home'&&!current.part}/>
    {languageError&&<div className="wrap persist-note" role="status">{t('번역 자료를 불러오지 못했어요')} <button type="button" className="text-link" onClick={()=>setLocale(locale)}>{t('다시 불러오기')}</button></div>}
    {storageError && <p className="persist-note" role="status">{t('브라우저 저장 공간에 접근할 수 없어 변경 사항을 이 탭에만 보관 중')}</p>}
    <main style={selected?styleVar('--wash',selected.color):undefined} data-scene={current.section==='home'&&['os','blog'].includes(current.part??'')?current.part:current.section} id="main-content" tabIndex={-1} ref={main}>
      <div aria-hidden="true" className="wav-backdrop" key={current.section+':'+(current.part??'')}/>
      {current.missing && <p className="wrap feed-note" role="status">{t('요청한 주소를 찾을 수 없어 홈을 열었어요')}</p>}
      <ViewBoundary key={current.section}><Suspense fallback={<div className="wrap page page-loading" role="status">{t('기록을 불러오는 중')}</div>}><Page route={current}/></Suspense></ViewBoundary>
    </main>
    <Footer/><MobileNavigation section={inside?'haus':current.section}/>
    {inside&&<ViewBoundary key="haus"><Suspense fallback={<div className="hausLoad" role="status">THE 24TH HAUS {locale==='en'?'Opening…':locale==='ja'?'入場中…':'입장 중…'}</div>}><Haus key={locationRoute.detail+"?"+locationRoute.query.toString()} route={locationRoute} exit={()=>background.current?history.back():location.replace('#/home')}/></Suspense></ViewBoundary>}
  </EditorialAudioProvider>
}
