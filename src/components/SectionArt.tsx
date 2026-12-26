import './section-art.css'
import {useToday} from '../app/dates'
import {useWav} from '../app/wavState'
import {members} from '../data/catalog'
import {currentPortrait} from '../data/currentPortrait'
import {asset} from '../data/DataSyncService'

type Gallery='members'|'objekt'|'exhibition'|'my'|'archive'|'media'|'lab'
export default function SectionArt({kind}:{kind:Gallery}){
  const day=useToday()
  const wav=useWav()
  const index=Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%24
  const photos=Array.from({length:3},(_,i)=>members[(index+8*i)%24])
  const year=day.slice(0,4)
  if(kind==='lab'||kind==='media'||kind==='exhibition')return null
  return <div className={'section-art art-'+kind} aria-hidden="true">
    {kind==='members'&&photos.map(m=><figure key={m.id} style={{borderColor:m.color}}>
      <img src={asset(currentPortrait(m.id).image)} alt=""/><figcaption>{m.id}</figcaption>
    </figure>)}
    {kind==='objekt'&&photos.map(m=><img key={m.id} src={asset(currentPortrait(m.id).image)} alt=""/>)}
    {kind==='archive'&&<b>2022 — {year}</b>}
    {kind==='my'&&<><i/><div><span>WAV</span><small>{wav.favorites.length?wav.favorites.slice(0,3).join(' '):'THE 24TH'}</small></div></>}
  </div>
}
