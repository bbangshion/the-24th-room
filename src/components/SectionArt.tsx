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
  return <div className={'section-art art-'+kind} aria-hidden="true">
    {kind==='members'&&photos.map(m=><figure key={m.id} style={{borderColor:m.color}}>
      <img src={asset(currentPortrait(m.id).image)} alt=""/><figcaption>{m.id}</figcaption>
    </figure>)}
    {kind==='objekt'&&photos.map(m=><img key={m.id} src={asset(currentPortrait(m.id).image)} alt=""/>)}
    {kind==='exhibition'&&[0,1,2].map(i=><i key={i}/>)}
    {kind==='archive'&&<><i/><i/><b>2022<br/>{year}</b></>}
    {kind==='media'&&<div>{Array.from({length:23},(_,i)=><i key={i} style={{height:(14+Math.abs(Math.sin(i*1.3)*Math.cos(i*.28))*80)+'%',animationDelay:40*i+'ms'}}/>)}</div>}
    {kind==='lab'&&<svg viewBox="0 0 120 120" fill="none">
       {[22,38,52].map(r=><circle key={r} cx="60" cy="60" r={r} stroke="currentColor" strokeWidth=".65" opacity=".52"/>)}
       {members.map((m,i)=>{
         const a=i*Math.PI/12,r=[52,38,22,52][i%4]
         return <circle key={m.id} cx={60+r*Math.cos(a)} cy={60+r*Math.sin(a)} r="3" fill={m.color}/>
       })}<text x="60" y="67" textAnchor="middle" fill="currentColor" fontSize="22">24</text>
    </svg>}
    {kind==='my'&&<><i/><div><span>WAV</span><small>{wav.favorites.length?wav.favorites.slice(0,3).join(' '):'THE 24TH'}</small></div></>}
  </div>
}
