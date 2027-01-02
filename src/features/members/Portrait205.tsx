import {useRef,useState} from 'react'
import {Heart} from 'lucide-react'
import {href} from '../../app/routes'
import {toggleFavorite,useWav} from '../../app/wavState'
import type {Member} from '../../data/model'
import {currentPortrait} from '../../data/currentPortrait'
import {getLocale,t} from '../../i18n/locale'
import {wording} from '../../i18n/wording.js'
import {L} from '../../i18n/inline183'
import {memberName} from '../../i18n/records'
import {MemberPortrait,PortraitCredit} from '../../components/Cards'
import {External,LazyImage,Modal,TextLink} from '../../components/ui'
import letters from './letters205.json'
import './portrait2061.css'

import {albumPortrait as file,firstLook,coverKey,preferredCover} from './portraitSet205'
const label=(i:number)=>i?'Portrait 0'+i:'Objekt'
// The exhibition frames mix full-page portraits and landscape spreads.
const landscapeShots=[
  [1,3,9,10,11,12,13,14,15,17,18],
  [1,3,5,6,7,8,9,10,11,12,13,17,22,23,24],
  [1,2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,22,23,24]
]
export function DirectoryShot({m,look}:{m:Member;look?:number}){
  return <LazyImage src={file(m,look&&[1,2,3].includes(look)?look:firstLook[m.index-1])} backup={currentPortrait(m.id).image} alt={memberName(m)} label={m.id}/>
}
function localDate(value:string){
  return new Intl.DateTimeFormat(getLocale(),{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}).format(new Date(value+'T00:00:00Z'))
}
export default function Portrait205({m}:{m:Member}){
  const original=firstLook[m.index-1]
  const [selected,pick]=useState(()=>preferredCover(m))
  const defaultFrame=useRef<HTMLButtonElement>(null)
  const [temporary,setTemporary]=useState(false)
  const wide=landscapeShots[selected-1]?.includes(m.index)
  const choose=(i:number)=>{
    pick(i)
    try{
      if(i===original)localStorage.removeItem(coverKey(m))
      else localStorage.setItem(coverKey(m),String(i))
      setTemporary(false)
    }catch{setTemporary(true)}
  }
  const [zoom,setZoom]=useState(false)
  const saved=useWav().favorites.includes(m.id)
  const message=letters[m.id as keyof typeof letters]
  const name=memberName(m)
  const imgName=name+' '+label(selected)
  const card=currentPortrait(m.id)
  const attachment=selected?file(m,selected,true):card.high
  const backup=selected?file(m,selected):card.image
  return <>
    <article className="portrait205 spread2061">
      <figure data-wide={wide||undefined}>
        <div className="frames205" role="group" aria-label={L('표지 사진','Choose a cover','表紙を選ぶ')}>
          {[1,2,3,0].map(i=><button type="button" key={i} ref={i===original?defaultFrame:undefined} aria-label={label(i)} data-landscape={landscapeShots[i-1]?.includes(m.index)||undefined} aria-pressed={selected===i} onClick={()=>choose(i)}>
            {i?<LazyImage src={file(m,i)} alt="" as="span" label={'0'+i}/>:<span className="profile-print"><MemberPortrait member={m} high/></span>}
            <span className="frameNo2061">{i?'0'+i:'Objekt'}</span>
          </button>)}
        </div>
        <button type="button" className="artwork205" data-card={!selected||undefined} aria-label={name+' '+L('사진 크게 보기','View full portrait','写真を拡大')} onClick={()=>setZoom(true)}>
          <LazyImage key={attachment} src={attachment} backup={backup} alt={imgName} as="span" label={m.id}/>
        </button>
        <figcaption>
          <span className="print2061"><strong>{label(selected)}</strong>
            {selected?m.officialPost&&<External href={m.officialPost}>{L('공식 게시물','Official post','公式投稿')}</External>:<PortraitCredit member={m}/>}
          </span>
          <span className="preference2061" role="status">
            {temporary?L('이번에만 표시해요','This visit only','今回は表示のみ'):
              selected===original?L('고른 표지는 이 브라우저에 저장돼요','This browser remembers your choice','このブラウザに表紙を保存します'):
              L('내 표지로 저장했어요','Cover saved here','表紙を保存しました')}
          </span>
          {selected!==original&&<button type="button" onClick={()=>{choose(original);defaultFrame.current?.focus({preventScroll:true})}}>{L('기본 표지로','Reset cover','元に戻す')}</button>}
        </figcaption>
      </figure>
      <div className="story205">
        <header className="identity2061">
          <div className="folio205"><b>{m.id}</b><span>tripleS</span><span>{m.representative}</span></div>
          <h1 aria-label={getLocale()==='ja'?m.ja:undefined} tabIndex={-1}>{m.en}</h1>
          <div className="names205"><strong>{m.ko}</strong><span>{wording(m.ja)}</span><span>{m.fullNameEn}</span></div>
        </header>
        {message&&<div className="letter205"><small>From WAV</small><p>{L(message[0],message[1],message[2])}</p></div>}
        <dl className="dates205">
          <div><dt>{L('멤버 공개일','Member reveal','メンバー公開日')}</dt><dd><External href={m.revealSource}><time dateTime={m.reveal}>{localDate(m.reveal)}</time></External></dd></div>
          <div><dt>{t('생일')}</dt><dd><time dateTime={m.birth}>{localDate(m.birth)}</time></dd></div>
        </dl>
        <div className="actions205">
          <button type="button" className="button outline" aria-pressed={saved} onClick={()=>toggleFavorite(m.id)}><Heart size={17} aria-hidden fill={saved?'currentColor':'none'}/>{saved?t('최애 등록됨'):t('최애 등록')}</button>
          <a href={href('exhibition',m.id)} className="button primary">{L('전시 보기','Visit exhibition','展示を見る')}<span>{wording(m.room.title)}</span></a>
        </div>
      </div>
    </article>
    <div className="resources205 member-identity">
      <TextLink href={href('home','os',{member:m.id},'desk')}>WAV OS</TextLink>
      <TextLink href={href('members',m.id,{source:'x'},'gallery')}>{t('공식 X')}</TextLink>
      <TextLink href={href('members',m.id,{source:'room'},'gallery')}>COSMO Room</TextLink>
      <TextLink href={href('members',m.id,{source:'fan'},'gallery')}>{t('팬 직캠')}</TextLink>
      {m.feature&&<TextLink href={m.feature.url} external>{t('기존 아카이브 원문')}</TextLink>}
    </div>
    {zoom&&<Modal className="zoom205" label={imgName} onClose={()=>setZoom(false)}><LazyImage src={attachment} backup={backup} alt={imgName} label={name}/></Modal>}
  </>
}
