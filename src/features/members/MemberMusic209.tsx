import {useState} from 'react'
import {useToday, validDay} from '../../app/dates'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {dimensionIndex, releases} from '../../data/catalog'
import type {Member} from '../../data/model'
import {L} from '../../i18n/inline183'
import {useLocale} from '../../i18n/locale'
import {editionMap204} from '../media/editionMap204'
import './memberMusic209.css'

// The four msnz MVs share ONE album, but each song belongs to a different unit.
const units:Record<string,string>={
  'Cameo Love':'moon', 'Bubble Gum Girl':'sun', 'Fly Up':'neptune', 'Q&A':'zenith',
}
const catalogue=Object.entries(editionMap204).flatMap(([video,edition])=>{
  if(edition.album==='baby-flower-jp')return []
  const album=releases.find(r=>r.id===edition.album)
  if(!album||album.upcoming||!validDay(album.date))return []
  // Dream Drip has a reviewed edition binding but no video field on the track.
  const track=album.tracks.find(t=>t.video===video||(!t.video&&t.title===edition.title))
  if(!track)return []
  const unit=album.dimension==='msnz'?units[track.title]:album.dimension
  const roster=unit&&dimensionIndex.get(unit)
  if(!roster)return []
  // Touch+ explicitly credits an additional participant outside the regular unit.
  // Album-wide personnel can include songwriters for other tracks.
  const cast=album.id==='touch-plus'?track.members:roster.members
  return [{video,cover:edition.cover,title:edition.title,date:album.date,cast}]
}).sort((a,b)=>b.date.localeCompare(a.date))

export default function MemberMusic209({member}:{member:Member}){
  useLocale()
  const today=useToday()
  const [openFor,show]=useState<string>()
  const expanded=openFor===member.id
  const songs=catalogue.filter(s=>s.date<=today&&s.cast.includes(member.id))
  if(!songs.length)return null
  const label=L('실시간 파트 분석','Live parts','リアルタイムパート分析')
  return <section className="memberMusic209" data-member={member.id} aria-label={label}>
    <div className="musicTop209">
      <h3>{L('참여곡','Featured tracks','参加曲')} <em>Live Parts</em></h3>
      {songs.length>4&&<button type="button" className="musicAll209" aria-expanded={expanded}
        onClick={()=>show(expanded?undefined:member.id)}>
        {expanded?L('접기','Show less','閉じる'):L('전체 '+songs.length+'곡 보기','All '+songs.length+' tracks','全'+songs.length+'曲を見る')}
      </button>}
    </div>
    <p>{L('참여곡을 누르면 실시간 파트 분석이 열려요',
      'Select a track to open Live Parts',
      '参加曲を選ぶとリアルタイムパート分析が開きます')} <span>{L('분석에는 추정 구간도 포함돼요','Some vocal timings are estimates','歌唱区間には推定も含まれます')}</span></p>
    <div className="musicTiles209">
      {songs.slice(0,expanded?songs.length:4).map(({video,title,cover,date})=>
        <a key={video} href={href('media','parts',{video})} data-video={video} aria-label={title+' '+label}>
          <img src={asset(cover)} loading="lazy" decoding="async" alt=""/>
          <strong>{title}</strong>
          <time dateTime={date}>{date.replaceAll('-',' / ')}</time>
        </a>)}
    </div>
  </section>
}
