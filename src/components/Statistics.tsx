import {albumArtwork} from '../data/albumArtwork'
import {Source183} from './Sources183'
import './releases.css'
import { recordText } from '../i18n/records'
import { t,getLocale } from '../i18n/locale'
import type { ReactNode } from 'react'
import { External, formatted, LazyImage } from './ui'
import { dateText } from '../app/dates'
import type { Release } from '../data/model'

export interface Bar { label:string; count:number; hint?:string; color?:string; portrait?:{src:string;focus:string} }
export function Bars({ data,label }: {data:Bar[];label:string}) {
  const max=Math.max(1,...data.map(row=>row.count))
  return <div className="bars" role="group" aria-label={label}>{data.map(row=><div className="bar" key={row.label}>
    <span>{row.portrait && <img loading="lazy" src={row.portrait.src} alt="" style={{objectPosition:row.portrait.focus+" 30%"}}/>}{recordText(row.label)}</span><div className="bar-track" aria-hidden="true"><i style={{width:`${row.count/max*100}%`,backgroundColor:row.color}}/></div><strong>{formatted(row.count)}</strong>
    {row.hint && <small>{recordText(row.hint)}</small>}
  </div>)}</div>
}
const localAlbums = new Set(["dream-drip", "i-want-you-to-know", "see-you", "andless", "welcome-to-heaven", "dna", "world-wild-women", "dream-dress", "baby-flower-city-remixes", "baby-flower-jp", "baby-flower", "love-pop-pt1", "tokimetique", "4study4work4inst-vol-3", "beyond-beauty", "secrethimitsubimil", "password", "bon-appetit-ost-4", "pink-power", "assemble25", "girls-never-die-jp", "rising-jp", "paindrop", "4study4work4inst-2", "first-night-of-snow", "closer", "dreaming", "untitled", "polaroid", "performante", "hash", "glow", "assemble24", "knight-flower-ost-4", "4study4work4inst-1", "aria", "nxt", "mujuk", "muhan", "cherry-gene", "touch-plus", "dr-romantic-3-ost-7", "aesthetic", "assemble", "reborn-rich-ost-3", "access", "we-are-the-one"])
export function ReleaseList({ list, activeId, activeTrack, related }: {list:Release[];activeId?:string;activeTrack?:string;related?:(id:string)=>ReactNode}) {
  return <div className="release-list">{list.map(release=><details className="release-row" key={release.id} open={release.id===activeId ? true : undefined}>
    <summary>{release.id==='love-pop-pt3'&&!release.cover ? <span className="image-frame" style={{display:'grid',placeItems:'center',background:'#32242e',color:'#ffd5df',fontSize:11,lineHeight:1.2,textAlign:'center'}}>LOVE<br/>&amp;POP<br/>pt.3</span> : <LazyImage src={release.id==='lit-pop'?'media/haus/lit-pop.webp':localAlbums.has(release.id)?albumArtwork(release.id):release.cover} backup={release.cover?.includes('.mzstatic.com/')?release.cover:undefined} alt="" label="ALBUM"/>}<div><span>{dateText(release.date)} {recordText(release.artist)}{release.upcoming && t(' · 발표 일정')}</span><strong>{recordText(release.title)}</strong></div></summary>
    <div className="release-tracks">{release.tracks.length>0 && <ol>{release.tracks.map((track,index)=><li key={`${index}-${track.title}`} data-highlighted={release.id===activeId && track.title===activeTrack || undefined}>
      {track.source?<External href={track.source}>{recordText(track.title)}</External>:recordText(track.title)}{track.lead && <small>{t('타이틀')}</small>}
      {!release.upcoming&&release.date>='2022-10-28'&&<a className="credit" href={'#/home/haus/lounge?panel=deck18&album='+encodeURIComponent(release.id)+'&track='+index}>{getLocale()==='ko'?'노래만 듣기':getLocale()==='ja'?'曲を聴く':'Audio only'}</a>}
      {track.video && <External href={`https://www.youtube.com/watch?v=${track.video}`} className="credit">{t('영상')}</External>}
    </li>)}</ol>}<Source183 url={release.source} label={recordText(release.title)} group={t('디스코그래피')}/>{related?.(release.id)}</div>
  </details>)}</div>
}
