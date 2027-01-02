import { lazy, Suspense, useState } from 'react'
import { href } from '../../app/routes'
import { LazyImage, Modal } from '../../components/ui'
import { asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { t } from '../../i18n/locale'
import { L } from '../../i18n/inline183'
import { useContinue206 } from './useContinue206'
import { cover208 } from './cover208'
import './front206.css'

const groupSet=[640,1024,1536].map(width=>asset(cover208.photo(width))+' '+width+'w').join(', ')
const Playback=lazy(()=>import('./Playback2061'))
const Portraits=lazy(()=>import('./Portraits2061'))
function Entrances({today}:{today:string}){
  return <nav className="doors24" aria-label={t('빠른 이동')}>
    <button type="button" onClick={()=>{
      const node=document.getElementById('today24')
      node?.focus({preventScroll:true})
      node?.scrollIntoView({block:'start'})
    }}><i aria-hidden="true" className="doorPhoto doorPhoto-today"/><span>{t('오늘의 WAV')}</span><small>{today.replaceAll('-','.')}</small></button>
    <a href={href('exhibition')}><i aria-hidden="true" className="doorPhoto doorPhoto-rooms"/><span>{t('전시')}</span><small>{t('24개의 방')}</small></a>
    <a href={href('archive','search')}><i aria-hidden="true" className="doorPhoto doorPhoto-archive"/><span>{t('아카이브')}</span><small>WAV ARCHIVE</small></a>
    <a href={href('objekt','catalog')}><i aria-hidden="true" className="doorPhoto doorPhoto-objekt"/><span>Objekt</span><small>{t('도감')}</small></a>
    <a href={href('home','os')}><i aria-hidden="true" className="doorPhoto doorPhoto-os"/><span>WAV OS</span><small>WORKSPACE</small></a>
  </nav>
}
export default function Front206({today}:{today:string}){
  const saved=useContinue206()
  const [group,showGroup]=useState(()=>!new URLSearchParams(location.hash.split('?')[1]).has('view','members'))
  function setGroup(all:boolean){
    showGroup(all)
    const url=new URL(location.href)
    const [path,search]=url.hash.split('?')
    const query=new URLSearchParams(search)
    if(all)query.delete('view')
    else query.set('view','members')
    url.hash=(path||href('home'))+(query.size?'?'+query:'')
    history.replaceState(history.state,'',url)
  }
  const [zoom,enlarge]=useState(false)
  const full=L('완전체','All 24','全員')
  const individual=L('한 명씩','Portraits','一人ずつ')
  const expand=L('크게 보기','Full size','拡大')
  const alt=t('콘크리트 전시 공간에 모인 tripleS 완전체 콘셉트 사진')
  return <section className="wrap hero front206" aria-labelledby="platform-title" data-view={group?'group':'members'}>
    <div className="hero-copy">
      <div className="imprint206">tripleS<i aria-hidden/>S01 — S24</div>
      <h2 id="platform-title" tabIndex={-1} aria-live="polite">
        {group?<><span>The</span> <em>Twenty Four</em></>:<><span>tripleS</span> <em>Portraits</em></>}
      </h2>
      <p>{group?L('한 명씩 처음 만났던 그날부터\n스물넷이 함께하는 지금까지','From each first hello\nto all twenty-four together','ひとりずつ出会ったあの日から\n24人が揃った今まで'):
        L('보고 싶은 얼굴을 누르면 그 멤버의 이야기가 열려요','Choose a portrait to open her story','写真を選ぶとそのメンバーの物語が開きます')}</p>
      <div className="links206">
        <a href={href('home','story',group?undefined:{view:'members'})}>{L('표지 이야기','Cover story','表紙の物語')}</a>
        <a href={href('members')}>{L('멤버 기록','Members','メンバー')}</a>
      </div>
      {saved&&<Suspense fallback={null}><Playback saved={saved}/></Suspense>}
    </div>
    <figure className="hero-visual">
      <div className="mat206">
        {group?<button type="button" className="group2061" aria-label={full+' '+expand} onClick={()=>enlarge(true)}>
          <LazyImage as="span" src={cover208.photo(1024)} backup="media/entrance-group-640.jpg" alt={alt} label="tripleS LOVE&POP" srcSet={groupSet} sizes="(max-width: 820px) 100vw, (max-width: 1279px) 60vw, (max-width: 2099px) min(62vw, 1230px), min(59vw, 1588px)"/>
        </button>:<Suspense fallback={<progress/>}><Portraits/></Suspense>}
      </div>
      <figcaption>
        <span className="contact-strip" aria-hidden="true">{members.map(m=><i key={m.id} style={{background:m.color}}/>)}</span>
        <span className="coverSeries210">{group?'LOVE&POP　PT 02':'S01 — S24'}</span>
        <div className="switch206" role="group" aria-label={L('홈 표지','Cover','表紙')}>
          <button type="button" aria-pressed={group} onClick={()=>setGroup(true)}>{full}</button>
          <button type="button" aria-pressed={!group} onClick={()=>setGroup(false)}>{individual}</button>
        </div>
      </figcaption>
    </figure>
    <Entrances today={today}/>
    {zoom&&<Modal className="loupe2061" label="tripleS LOVE&POP" onClose={()=>enlarge(false)}>
      <img src={asset(cover208.photo(1536))} alt={alt}/>
    </Modal>}
  </section>
}
