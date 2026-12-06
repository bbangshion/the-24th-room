import type { ReactNode } from 'react'
import { External, formatted, LazyImage } from './ui'
import { dateText } from '../app/dates'
import type { Release } from '../data/model'

export interface Bar { label:string; count:number; hint?:string; color?:string }
export function Bars({ data,label }: {data:Bar[];label:string}) {
  const max=Math.max(1,...data.map(row=>row.count))
  return <div className="bars" role="group" aria-label={label}>{data.map(row=><div className="bar" key={row.label}>
    <span>{row.label}</span><div className="bar-track" aria-hidden="true"><i style={{width:`${row.count/max*100}%`,backgroundColor:row.color}}/></div><strong>{formatted(row.count)}</strong>
    {row.hint && <small>{row.hint}</small>}
  </div>)}</div>
}
export function ReleaseList({ list, activeId, activeTrack, related }: {list:Release[];activeId?:string;activeTrack?:string;related?:(id:string)=>ReactNode}) {
  return <div className="release-list">{list.map(release=><details className="release-row" key={release.id} open={release.id===activeId ? true : undefined}>
    <summary><LazyImage src={release.cover} alt="" label="ALBUM"/><div><span>{dateText(release.date)} · {release.artist}{release.upcoming && ' · 발표 일정'}</span><strong>{release.title}</strong></div></summary>
    <div className="release-tracks">{release.tracks.length>0 && <ol>{release.tracks.map((track,index)=><li key={`${index}-${track.title}`} data-highlighted={release.id===activeId && track.title===activeTrack || undefined}>
      {track.source?<External href={track.source}>{track.title}</External>:track.title}{track.lead && <small>타이틀</small>}
      {track.video && <External href={`https://www.youtube.com/watch?v=${track.video}`} className="credit">영상</External>}
    </li>)}</ol>}<External href={release.source} className="text-link">발매 출처</External>{related?.(release.id)}</div>
  </details>)}</div>
}
