import {href} from '../../app/routes'
import {memberIndex} from '../../data/catalog'
import {asset} from '../../data/DataSyncService'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {currentPortrait} from '../../data/currentPortrait'
import type {MemberId} from '../../data/model'
import {preferredCover,albumPortrait,focusPoint} from '../members/portraitSet205'
import './postcard212.css'

export default function Postcard212({ids,count,compact,ready}:{ids:MemberId[];count:number;compact?:boolean;ready:boolean}){
 const heading=count?L('WAV가 잠시 자리를 비운 사이','While you were away','WAVがお休みの間に'):
   L('오늘도 보고 싶은 네 사람','Four faces I missed today','今日も会いたい4人')
 return <section className="postcard212" data-compact={compact||undefined}>
  <div className="letterhead212"><small>MY WAV <i aria-hidden="true"/> DAILY BRIEFING</small>
   <h2>{heading}</h2>
   <p aria-live="polite">{count?L('아직 못 본 소식 '+count.toLocaleString()+'건',count+' unread updates','未読のお知らせ '+count+'件'):
     ready?L('새로 확인할 소식은 없어요','You’re all caught up','未読のお知らせはありません'):L('최근 소식을 확인하고 있어요','Checking the latest updates','最新情報を確認しています')}</p>
   <nav>{compact&&<a href={href('my','brief')}>{L('브리핑 열기','Open briefing','お知らせを開く')}</a>}
    <a href={href('my','four')}>{L('함께 나온 영상','Together on screen','共演動画')}</a>
    <a href={href('my','journal')}>{L('감상 기록','Viewing journal','鑑賞記録')}</a>
   </nav>
  </div>
  <div className="portraits212">
   {ids.map(id=>{
    const m=memberIndex.get(id)!,pick=preferredCover(m)
    return <a key={id} href={href('my','four',{member:id})}>
     <img src={asset(pick?albumPortrait(m,pick):currentPortrait(id).image)} loading={compact?'lazy':'eager'} alt="" style={{objectPosition:pick?focusPoint(m,pick)+' 26%':'center 23%'}}/>
     <span><small>{m.id}</small>{memberName(m)}</span>
    </a>
   })}
  </div>
 </section>
}
