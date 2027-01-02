import { useState } from 'react'
import { href } from '../../app/routes'
import { LazyImage } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { currentPortrait } from '../../data/currentPortrait'
import { t } from '../../i18n/locale'
import { L } from '../../i18n/inline183'
import { memberName, recordText } from '../../i18n/records'
import { editionMap204 } from '../media/editionMap204'
import { albumPortrait, firstLook } from '../members/portraitSet205'
import { useContinue206 } from './useContinue206'
import { homeLabel } from './homeLabel'
import './front206.css'

const groupSet=[640,1024,1536].map(width=>asset('media/hero-'+width+'.webp')+' '+width+'w').join(', ')
type View='group'|'members'|'resume'
function stripTime(seconds:number){
  const code=new Date(seconds*1000).toISOString()
  return code.slice(seconds>=3600?11:14,19)
}
function Portraits(){
  return <div className="proof206">{members.map(m=>
    <a key={m.id} href={href('members',m.id)} aria-label={m.id+' '+memberName(m)}>
      <LazyImage src={albumPortrait(m,firstLook[m.index-1])} backup={currentPortrait(m.id).image} alt="" label={m.id}/>
      <span>{m.id}</span>
    </a>)}</div>
}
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
  // A deliberate cover selection wins over any late arrival from the video index.
  const [choice,select]=useState<View>()
  const current=choice==='members'?'members':saved&&choice!=='group'?'resume':'group'
  const resume=current==='resume'?saved:null
  const edition=resume?editionMap204[resume.video.id]:undefined
  const time=resume?stripTime(resume.seconds):''
  const title=resume?(edition?.title||homeLabel(recordText(resume.video.title))):''
  const views:Partial<Record<View,string>>={
    group:L('완전체','All 24','全員'),members:L('한 명씩','Portraits','一人ずつ'),
    ...(saved?{resume:L('이어 보기','Resume','続きから')}:{})
  }
  const rooms=href('exhibition')
  const group=current==='group'
  return <section className="wrap hero front206" aria-labelledby="platform-title" data-view={current}>
    <div className="hero-copy">
      <div className="imprint206">tripleS<i aria-hidden/>{resume?'PLAYBACK':group?'S01 — S24':'PORTRAITS'}</div>
      <h2 id="platform-title" tabIndex={-1} aria-live="polite" data-long={title.length>15||undefined}>
        {resume?title:group?<><span>The</span> <em>Twenty Four</em></>:<><span>tripleS</span> <em>Portraits</em></>}
      </h2>
      <p>{resume?L('마지막으로 보던 장면을 남겨 뒀어요','Right where you left off','前回の続きから見られます'):group?
        t('트리플에스를 좋아하는 한 명의 WAV가 하나씩 모아온 기록입니다'):
        L('보고 싶은 얼굴을 누르면 그 멤버의 이야기가 열려요','Choose a portrait to open her story','写真を選ぶとそのメンバーの物語が開きます')}</p>
      <div className="links206">
        {resume?<a href={resume.url} className="continue206" aria-label={title+' '+time+' '+views.resume}>{L(time+'부터 이어 보기','Resume at '+time,time+' から再生')}</a>:
          <a href={rooms}>{L('전시 보러 가기','Visit exhibition','展示を見る')}</a>}
        <a href={href('members')}>{L('멤버 기록','Members','メンバー')}</a>
      </div>
    </div>
    <figure className="hero-visual">
      <div className="mat206" key={current}>
        {resume?<a className="film206" href={resume.url} aria-label={title+' '+time}>
          {edition?<LazyImage src={edition.cover} alt={title} label={title}/>:<VideoThumbnail id={resume.video.id} large label={title}/>}
          <span>{time}</span>
        </a>:group?<LazyImage src="media/hero-1024.webp" backup="media/entrance-group-640.jpg" alt={t('콘크리트 전시 공간에 모인 tripleS 완전체 콘셉트 사진')} label="tripleS LOVE&POP" srcSet={groupSet} sizes="(max-width: 820px) 100vw, (max-width: 1460px) 55vw, 900px"/>:<Portraits/>}
      </div>
      <figcaption>
        <span className="contact-strip" aria-hidden="true">{members.map(m=><i key={m.id} style={{background:m.color}}/>)}</span>
        <div className="switch206" role="group" aria-label={L('홈 표지','Cover','表紙')}>
        {(Object.keys(views) as View[]).map(id=><button key={id} type="button" aria-pressed={current===id} onClick={()=>select(id)}>{views[id]}</button>)}
        </div>
      </figcaption>
    </figure>
    <Entrances today={today}/>
  </section>
}
