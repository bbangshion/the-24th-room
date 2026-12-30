import {lazy,Suspense,useMemo,useState} from 'react'
import {L} from '../os/common'
import {useInstagramHistory} from '../instagram/useInstagramHistory'
import type {InstagramPost} from '../../data/instagramSchema.mjs'

const Viewer=lazy(()=>import('../live/NativeReelsViewer'))
export function Reels({pause}:{pause:()=>void}) {
  const [month,pick]=useState('')
  const [playing,play]=useState<{posts:InstagramPost[];startAt:number}|null>(null)
  const {index,period,unavailable}=useInstagramHistory(true,month,true)
  const months=index?.months??[]
  const active=month||months[0]?.month||''
  const posts=useMemo(()=>period?.items.filter(row=>row.kind==='video'&&row.permalink.startsWith('https://www.instagram.com/reel/'))??[],[period])
  return <div>
    <div className="line70">
      <select aria-label="Instagram Reels" value={active} onChange={e=>pick(e.target.value)}>
        {months.map(x=><option key={x.month}>{x.month}</option>)}
      </select>
      <a href="https://www.instagram.com/triplescosmos/reels/" target="_blank" rel="noreferrer">Instagram</a>
    </div>
    <div className="queue118">
      {posts.map((row,i)=><button type="button" className="track70" key={row.id} onClick={()=>{pause();play({posts,startAt:i})}}>
        <small>{row.day}</small>{row.caption.split('\n')[0]||'Reel'}</button>)}
      {index===null||unavailable||index&&!months.length||period&&!posts.length?L('표시할 릴스가 없어요','No reels available','表示できません'):!period&&'…'}
    </div>
    {playing&&<Suspense fallback={<p role="status">…</p>}><Viewer {...playing} close={()=>play(null)}/></Suspense>}
  </div>
}
