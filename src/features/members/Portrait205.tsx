import {useState} from 'react'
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

import {albumPortrait as file,firstLook} from './portraitSet205'
const label=(i:number)=>i?'Andless 0'+i:'Objekt'
export function DirectoryShot({m}:{m:Member}){
  return <LazyImage src={file(m,firstLook[m.index-1])} backup={currentPortrait(m.id).image} alt={memberName(m)} label={m.id}/>
}
function localDate(value:string){
  return new Intl.DateTimeFormat(getLocale(),{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}).format(new Date(value+'T00:00:00Z'))
}
export default function Portrait205({m}:{m:Member}){
  const [selected,pick]=useState(firstLook[m.index-1])
  const [zoom,setZoom]=useState(false)
  const saved=useWav().favorites.includes(m.id)
  const message=letters[m.id as keyof typeof letters]
  const name=memberName(m)
  const imgName=name+' '+label(selected)
  const card=currentPortrait(m.id)
  const attachment=selected?file(m,selected,true):card.high
  const backup=selected?file(m,selected):card.image
  return <>
    <article className="portrait205">
      <figure>
        <button type="button" className="artwork205" data-card={!selected||undefined} aria-label={name+' '+L('사진 크게 보기','View full portrait','写真を拡大')} onClick={()=>setZoom(true)}>
          <LazyImage key={attachment} src={attachment} backup={backup} alt={imgName} as="span" label={m.id}/>
        </button>
        <figcaption><span>{label(selected)}</span>
          {selected?m.officialPost&&<External href={m.officialPost}>{L('공식 사진','Official photo','公式写真')}</External>:<PortraitCredit member={m}/>}
        </figcaption>
      </figure>
      <div className="story205">
        <div className="folio205"><b>{m.id}</b><span>tripleS</span><span>{m.representative}</span></div>
        <h1 aria-label={getLocale()==='ja'?m.ja:undefined} tabIndex={-1}>{m.en}</h1>
        <div className="names205"><strong>{m.ko}</strong><span>{wording(m.ja)}</span><span>{m.fullNameEn}</span></div>
        {message&&<div className="letter205"><small>From WAV</small><p>{L(message[0],message[1],message[2])}</p></div>}
        <dl className="dates205">
          <div><dt>{L('멤버 공개일','Member reveal','メンバー公開日')}</dt><dd><External href={m.revealSource}><time dateTime={m.reveal}>{localDate(m.reveal)}</time></External></dd></div>
          <div><dt>{t('생일')}</dt><dd><time dateTime={m.birth}>{localDate(m.birth)}</time></dd></div>
        </dl>
        <div className="actions205">
          <button type="button" className="button outline" aria-pressed={saved} onClick={()=>toggleFavorite(m.id)}><Heart size={17} aria-hidden fill={saved?'currentColor':'none'}/>{saved?t('최애 등록됨'):t('최애 등록')}</button>
          <a href={href('exhibition',m.id)} className="button primary">{L('전시 보기','Visit exhibition','展示を見る')}<span>{wording(m.room.title)}</span></a>
        </div>
        <div className="frames205" role="group" aria-label={L('표지 사진','Choose a cover','表紙を選ぶ')}>
          {[1,2,3,0].map(i=><button type="button" key={i} aria-label={label(i)} aria-pressed={selected===i} onClick={()=>pick(i)}>
            {i?<LazyImage src={file(m,i)} alt="" as="span" label={'0'+i}/>:<span className="profile-print"><MemberPortrait member={m} high/></span>}
          </button>)}
          <small>{L('사진을 골라 보세요','Choose a portrait','写真を選ぶ')}<br/>{L('큰 사진을 누르면 전체가 보여요','Open the portrait for the full frame','大きな写真を押すと全体を表示')}</small>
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
