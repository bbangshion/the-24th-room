import {useMemo, useRef, useState} from 'react'
import {href} from '../../app/routes'
import {memberIndex, members} from '../../data/catalog'
import {DataSyncService, useFeed} from '../../data/DataSyncService'
import type {Member, MemberId, Video} from '../../data/model'
import {memberName} from '../../i18n/records'
import {t, useLocale} from '../../i18n/locale'
import {L} from '../../i18n/inline183'
import {VideoModal} from '../../components/Cards'
import {kstMinute, visibleVideo} from '../archive/activity186'
import {Portrait} from './guidePortrait2205'
import {dailyClip207} from '../home/dailyClips207'
import {memberNotes2205} from './memberNotes2205'
import {Listening, Story, Words} from './guideChapters2205'
import './firstVisit2205.css'

const memory='wav.firstVisit.lastMember.2205'
function readMember(id:string|null){
  if(id!==null)return memberIndex.get(id as MemberId)
  try{return memberIndex.get(sessionStorage.getItem(memory) as MemberId)}catch{return undefined}
}

function goToFaces(){
  const grid=document.querySelector<HTMLElement>('.fg2205 .fgGrid')
  const item=grid?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')??grid?.querySelector<HTMLButtonElement>('button')
  if(item){item.focus({preventScroll:true});item.scrollIntoView({block:item.getAttribute('aria-pressed')==='true'?'center':'start'})}
}

function Letter(){
  return <div className="fgLetter">
    <span className="fgLabel">{L('한 명의 WAV가','From one WAV','ひとりのWAVより')}</span>
    <h2>Dear <em>WAV</em></h2>
    <strong>{L('처음 눈에 들어온 멤버가 있나요?','Who caught your eye first?','最初に気になったのは誰ですか？')}</strong>
    <p>{L('스물넷의 이름을 다 외우지 않아도 괜찮아요','It’s okay if you don’t know all 24 names yet','24人の名前をまだ覚えていなくても大丈夫です')}<br/>
    {L('사진을 고르면 첫 인사와 평소 모습을 볼 수 있어요','Pick a portrait for a first hello and two little glimpses of her day','写真を選ぶと、初めての挨拶と普段の姿が見られます')}</p>
    <button className="fgLine fgSwitch" type="button" onClick={goToFaces}>{L('사진으로 멤버 찾기','Find a face','写真で探す')}</button>
    <div className="fgPostscript">
      <span className="fgLabel">SIGNAL 01 <time dateTime="2022-05-09">2022 / 05 / 09</time></span>
      <p>{L('서연이 혼자 집을 소개하던 날이 우리의 시작이었어요','Still deciding? Start with SeoYeon showing us around the house on her own','迷ったら、ソヨンがひとりで家を案内してくれた日から一緒に見ましょう')}</p>
      <a className="fgLine" href={href('media','signal',{video:'YKKxeYi9V5U'})}>{L('첫 SIGNAL 보기','Watch the first SIGNAL','最初のSIGNALを見る')}</a>
    </div>
  </div>
}

function MemberLetter({m,back}:{m:Member;back:()=>void}){
  const locale=useLocale()
  const {value,status}=useFeed('videos')
  const [playing,play]=useState<Video>()
  const clips=useMemo(()=>{
    const picks=(['intro','day','night'] as const).map(slot=>dailyClip207(m.id,slot))
    const ids=new Set(picks.map(p=>p?.id))
    const stamp=kstMinute()
    const confirmed=value.items.filter(v=>ids.has(v.id)&&v.members.includes(m.id)&&visibleVideo(v,stamp))
    return picks.flatMap((choice,i)=>{
      const film=choice&&confirmed.find(v=>v.id===choice.id)
      return film?[{film,label:i===0?L('첫 소개 영상','First introduction','初めての挨拶'):choice.title,i}]:[]
    })
  },[m,value,locale])
  const [ko,en,ja]=memberNotes2205[m.id]
  return <div className="fgSelected">
    <div className="fgReturn"><span className="fgLabel">{m.id} <span>{memberName(m)}</span></span>
      <button className="fgLine" type="button" onClick={back}>{L('첫 편지로','Read the letter','手紙に戻る')}</button></div>
    <div className="fgByline">
      <div className="fgPortrait"><Portrait m={m} large/></div>
      <div>
        <h2 aria-live="polite">{m.en}</h2>
        <div className="fgReveal">{L('멤버 공개','Revealed','メンバー公開')} <time dateTime={m.reveal}>{m.reveal.replaceAll('-',' / ')}</time></div>
        <p>{L(ko,en,ja)}</p>
      </div>
    </div>
    <div className="fgClips">
      {clips.map(({film,label,i})=><button type="button" key={film.id} data-film={film.id} onClick={()=>play(film)}>
        <span>0{i+1}</span><strong>{label}</strong><span>{L('보기','Watch','見る')}</span>
      </button>)}
      {clips.length<3&&<p role="status">{status==='fallback'?
        L('영상 목록을 불러와 주세요','Load the video list','映像の一覧を読み込んでください'):
        L('지금 확인할 수 있는 영상만 담았어요','Only available picks are shown','確認できた映像だけを掲載しています')}
        {' '}<button type="button" className="fgLine" onClick={()=>void DataSyncService.videos.refresh(true)}>{L('다시 확인','Refresh','再確認')}</button>
        {' '}<a className="fgLine" href={href('media','signal',{member:m.id})}>{L('멤버별 SIGNAL','Browse SIGNAL','メンバー別SIGNAL')}</a></p>}
    </div>
    <div className="fgLinks">
      <a href={href('members',m.id)}>{t('프로필')}</a>
      <a href={href('exhibition',m.id)}>{t('전시 입장')}</a>
      <a href={href('media','fancam',{member:m.id})}>{L('직캠','Fancams','チッケム')}</a>
      <button className="fgSwitch" type="button" onClick={goToFaces}>{L('멤버 바꾸기','Switch member','メンバー変更')}</button>
    </div>
    {playing&&<VideoModal video={playing} onClose={()=>play(undefined)}/>}
  </div>
}

const sections=['faces','songs','story','words'] as const
export default function FirstVisit({member}:{member:string|null}){
  const [choice,choose]=useState(()=>readMember(member))
  const panel=useRef<HTMLDivElement>(null)
  const locale=useLocale()
  const labels=[L('멤버','Members','メンバー'),L('첫 세 곡','Three songs','最初の3曲'),L('무대 뒤','Behind the scenes','舞台裏'),L('WAV 사전','WAV glossary','WAV用語集')]
  function select(m?:Member,returnToPanel=false){
    choose(m)
    try{if(m)sessionStorage.setItem(memory,m.id)
        else sessionStorage.removeItem(memory)}catch{/* Private windows can use the guide without storage */}
    const node=panel.current
    if(node&&(returnToPanel||node.getBoundingClientRect().top<65)){
      node.focus({preventScroll:true})
      node.scrollIntoView({block:'start'})
    }
  }
  return <article className="fg2205" lang={locale}>
    <header className="fgMast">
      <div><span className="fgLabel">FIRST VISIT</span><h1>{t('입덕 가이드')}</h1></div>
      <nav aria-label={t('입덕 가이드')}>{sections.map((key,i)=>
        <button type="button" key={key} onClick={()=>{
          if(key==='faces'&&window.matchMedia('(max-width:970px)').matches){goToFaces();return}
          const node=document.getElementById('fg-'+key)
          node?.focus({preventScroll:true})
          node?.scrollIntoView({block:'start'})
        }}><i>0{i+1}</i> {labels[i]}</button>)}</nav>
    </header>
    <section className="fgBook" id="fg-faces" tabIndex={-1} aria-label={labels[0]}>
      <div className="fgPaper" ref={panel} tabIndex={-1}>
        {choice?<MemberLetter key={choice.id} m={choice} back={()=>select(undefined,true)}/>:<Letter/>}
      </div>
      <div className="fgPrints">
        <div className="fgGrid">{members.map(m=>
          <button type="button" key={m.id} data-member={m.id} aria-label={m.id+' '+memberName(m)}
            aria-pressed={choice?.id===m.id} onClick={()=>select(m)}>
            <Portrait m={m}/><span><small>{m.id}</small> {memberName(m)}</span>
          </button>)}</div>
        <p>{L('S번호는 멤버가 공개된 순서예요','S numbers follow the order the members were introduced','S番号はメンバーが公開された順番です')}</p>
      </div>
    </section>
    <Listening pick={m=>select(m,true)}/>
    <Story/>
    <Words/>
    <footer className="fgEnd">
      <p>{L('다음에 무대를 볼 때 아는 얼굴 하나가 더 보이면 좋겠어요','I hope you spot one more familiar face at the next show','次のステージで、見覚えのある顔がひとり増えていたらうれしいです')}</p>
      <em>With love, WAV</em>
    </footer>
  </article>
}

