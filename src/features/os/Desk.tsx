import { currentPortrait } from '../../data/currentPortrait'
import {useState} from 'react'
import {useFeed,media as imagePath} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {href} from '../../app/routes'
import {useWav,toggleFavorite} from '../../app/wavState'
import {memberName,nameFor,recordText} from '../../i18n/records'
import type {Member,MemberId} from '../../data/model'
import {CopyLink,L,link,MemberSelect,num,portrait,useLocal,storageWarning} from './common'
import {kstDay} from '../../app/dates'
import {inHistory} from '../../components/Cards'
function MemberDesk({person}:{person:Member}){
  const id=person.id, photo=currentPortrait(id)
  const wav=useWav(), archive=useFeed('archive'), media=useFeed('videos')
  const [note,save,failed]=useLocal('note.'+id,'')
  const [right,pair]=useState<MemberId>(wav.favorites.find(x=>x!==id)??members.find(m=>m.id!==id)!.id)
  const photos=archive.value.photos.filter(x=>x.members.includes(id))
  const cards=archive.value.objekts.filter(x=>x.members.includes(id))
  const films=media.value.items.filter(x=>x.members.includes(id))
  const cams=films.filter(x=>x.fanFocus)
  const unwatched=films.filter(x=>!inHistory(x,wav.watched))
  const daily=unwatched[(Number(kstDay().replaceAll('-',''))+person.index)%unwatched.length]
  const common=films.filter(x=>x.members.includes(right))
  const two=photos.filter(x=>x.members.includes(right))
  const tab=(part:string)=>href('members',id,{},part)
  return <div className="osDesk">
    <article className="osHero">
      <img key={id} onError={e=>{if(e.currentTarget.src!==portrait(id))e.currentTarget.src=portrait(id)}} alt={memberName(person)} src={imagePath(photo.high)}/>
      <div><span className="osNumber">{id}</span>
      <h2><a href={href('members',id)}>{memberName(person)}</a></h2>
      <p>{person.room.title}</p>
      <div className="osActions"><button className="osBtn" aria-pressed={wav.favorites.includes(id)} onClick={()=>toggleFavorite(id)}>{wav.favorites.includes(id)?L('최애 해제','Unfavorite','推しを解除'):L('최애 등록','Favorite','推しに追加')}</button>
      <a className="osBtn" href={tab('history')}>{L('연대기','History','活動歴')}</a><CopyLink url={new URL('s/'+id.toLowerCase()+'/',document.baseURI).href}/></div>
      </div>
    <a className="osCredit" href={photo.source} target="_blank" rel="noreferrer">{photo.credit} ↗<br/><time dateTime={photo.released}>{L('사진 공개','Photo released','写真公開')} · {photo.released.replaceAll('-','.')}</time></a>
    </article>
    <article className="osPanel osNumbers">
      {[[L('사진','Photos','写真'),photos.length,tab('gallery')],[L('영상','Videos','動画'),films.length,link('channel',{member:id})],[L('팬 직캠','Fancams','ファンカム'),cams.length,href('members',id,{source:'fan'},'gallery')],['Objekt',cards.length,tab('objekt')]].map(([title,count,url])=>
        <a key={title} href={String(url)}><small>{title}</small><strong>{num(Number(count))}</strong></a>)}
      {(archive.status==='fallback'||media.status==='fallback')&&<small>{L('기본 자료 표시 중','Showing built-in data','基本データを表示中')}</small>}
    </article>
    <article className="osPanel"><div className="osTiny">01 / {L('안 본 영상','Unwatched','未視聴')}</div>
      {daily?<a className="osFeature" href={link('channel',{member:id,video:daily.id})}>
        <img onError={e=>{e.currentTarget.hidden=true}} key={daily.id} src={'https://i.ytimg.com/vi/'+daily.id+'/mqdefault.jpg'} alt=""/><span>{recordText(daily.title)}</span></a>:<p>{L('남은 영상 없음','Nothing left to watch','未視聴なし')}</p>}
      <a className="text-link" href={link('channel',{member:id})}>{num(unwatched.length)} · {L('채널 열기','Open channel','チャンネルを開く')} ↗</a>
    </article>
    <article className="osPanel"><div className="osTiny">02 / CHEMI</div>
      <div className="osActions">{memberName(person)} × <MemberSelect id={right} onChange={pair} exclude={id}/></div>
      <p>{L('공동 태그','Shared tags','共通タグ')} · {num(common.length)} {L('영상','videos','動画')} · {num(two.length)} {L('사진','photos','写真')}</p>
      <div className="osActions"><a className="text-link" href={href('lab','chemistry',{left:id,right})}>{nameFor(right)} · {L('케미 분석','Analyze','ケミ分析')} ↗</a>
      <a className="text-link" href={link('channel',{member:id,pair:right})}>{L('함께 나온 영상','Watch together','共演動画')} ↗</a></div>
    </article>
    <label className="osPanel"><span className="osTiny">03 / {L('이 기기의 멤버별 메모','Private note on this device','この端末のメモ')}</span>
      <textarea maxLength={500} placeholder={L('기억하고 싶은 순간','A moment to remember','覚えておきたい瞬間')} value={note} onChange={e=>save(e.target.value)}/>{failed&&storageWarning()}</label>
    <article className="osPanel"><div className="osTiny">04 / WAV</div><div className="osActions">
      <a className="osBtn" href={href('lab','daily')}>{L('오늘의 도전','Daily challenge','今日のチャレンジ')}</a>
      <a className="osBtn" href={link('passport',{member:id})}>{L('내 도장','My stamps','スタンプ')} · {Object.keys(wav.stamps).length}/24</a>
      <a className="osBtn" href={link('gallery',{member:id})}>{L('3D 입장','Enter in 3D','3Dで入場')}</a>
    </div></article>
  </div>
}
export default function Desk({member}:{member:Member}){return <MemberDesk key={member.id} person={member}/>}

