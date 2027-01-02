import {useState} from 'react'
import type {MemberId,Video} from '../data/model'
import {getLocale} from '../i18n/locale'
import {memberNames,nameFor} from '../i18n/records'
import {href} from '../app/routes'
import './cast.css'

const copy=(ko:string,en:string,ja:string)=>getLocale()==='ko'?ko:getLocale()==='ja'?ja:en
export const genreNames:Record<string,string>={shorts:'Shorts',mv:'MV',cover:'Cover',signal:'SIGNAL',stage:'Stage',dance:'Dance',variety:'Variety',radio:'Radio',secretbase:'SecretBase',cosmo:'Cosmo',behind:'Behind',drama:'Drama'}
export function Face({id}:{id:MemberId}){
  const i=Number(id.slice(1))-1
  return <i title={id+' '+nameFor(id)} aria-hidden className="wavFace" style={{backgroundPosition:(i%6*20)+'% '+(Math.floor(i/6)*100/3)+'%'}}/>
}
type Credits=Pick<Video,'members'|'memberBasis'|'credit220'|'tagged'|'descriptionState'>
export const foreground=(members:MemberId[],pinned:MemberId[]=[])=>[...new Set([...pinned.filter(id=>members.includes(id)),...members])]
export function Faces({members,limit=3}:{members:MemberId[];limit?:number}){
  return <span className="wavFaces" role="img" aria-label={memberNames(members)||copy('출연진 미확인','Cast unknown','出演者未確認')}>
    {members.slice(0,limit).map(id=><Face key={id} id={id}/>)}{members.length>limit&&<b>+{members.length-limit}</b>}
  </span>
}
export function Cast({video,full=false,pinned}:{video:Credits;full?:boolean;pinned?:MemberId[]}){
  const [open,set]=useState(false)
  const ids=foreground(video.members,pinned)
  const title=video.memberBasis==='title'
  const label=video.credit220==='broadcast'?copy('같은 무대에서 확인','Matched stage cast','同じステージで確認'):
    video.credit220==='episode'?copy('회차 기록','Episode cast','出演記録'):
    video.credit220==='unit'?copy('유닛 기록','Unit credits','ユニット記録'):
    title?copy('제목 기준','Title credits','タイトル基準'):copy('출연 멤버','Cast','出演メンバー')
  const basis=video.memberBasis==='description'?copy('설명란 태그','Description tags','概要欄タグ'):
    video.memberBasis==='episode'?copy('회차별 기록','Episode credits','各回の記録'):
    video.memberBasis==='official'?copy('공식 자료','Official source','公式資料'):undefined
  if(!ids.length&&video.tagged?.length)return <div className="wavCast pending">{copy('언급만 확인','Mention only','言及のみ')} {memberNames(video.tagged)}</div>
  if(!ids.length){
    const status=video.descriptionState==='none'?copy('개별 태그 없음','No member tags','個人タグなし'):
      video.descriptionState==='roster'?copy('전체 명단만 표기','Full roster only','全員の一覧のみ'):
      video.descriptionState==='review'?copy('출연 확인 필요','Cast under review','出演確認中'):
      copy('출연진 미확인','Cast unknown','出演者未確認')
    return <div className="wavCast pending">{status}</div>
  }
  return <div className="wavCast">
    {!full&&<button type="button" aria-expanded={open} onClick={()=>set(!open)} aria-label={label+' '+memberNames(ids)}>
      <Faces members={ids}/><span>{title?label:ids.length<3?ids.map(id=><span className="castName" key={id}>{nameFor(id)}</span>):ids.length===24?'tripleS':copy('출연 '+ids.length+'명',ids.length+' members',ids.length+'人出演')}</span>
      <b aria-hidden>{open?'−':'＋'}</b></button>}
    {(open||full)&&<div className="wavCredits">
      <div>{label} {ids.length}{basis&&<span>{basis}</span>}{video.memberBasis==='explorer'&&<a href="https://chemiexplorer.com/" rel="noreferrer" target="_blank">Chemi Explorer</a>}</div>
      {ids.map(id=><a key={id} href={href('members',id)}><Face id={id}/><span><small>{id}</small>{nameFor(id)}</span></a>)}
      {ids.length===2&&<a className="wavDuo" href={href('media','all',{member:ids[0],with:ids[1],duet:'1'})}>{copy('두 명만 태그된 영상','Only these two','この2人だけの動画')}</a>}
      {ids.length===2&&<a className="wavDuo" href={href('lab','chemistry',{left:ids[0],right:ids[1]})}>{copy('케미 지도','Pair map','ケミマップ')}</a>}
    </div>}
  </div>
}
