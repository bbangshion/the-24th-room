import {useState} from 'react'
import {ArrowUpRight,ChartNoAxesColumn,Activity,CalendarDays,Search} from 'lucide-react'
import {members} from '../../data/catalog'
import {href} from '../../app/routes'
import {useWav} from '../../app/wavState'
import {memberName} from '../../i18n/records'
import {L,link,portrait} from '../os/common'
import './hub.css'

export default function Hub(){
 const {favorites}=useWav()
 const [mode,select]=useState('desk')
 const [only,toggle]=useState(false)
 const filtered=only&&favorites.length>0
 const list=filtered?members.filter(x=>favorites.includes(x.id)):members
 const views=[['desk','WAV OS'],['photos',L('사진','Photos','写真')],['fan',L('팬 직캠','Fancams','ファンカム')],['objekt','Objekt']]
 const tools=[
  [ChartNoAxesColumn,'pulse',L('뮤비 순위','MV charts','MVランキング')],
  [Activity,'chain',L('온체인','On-chain','オンチェーン')],
  [CalendarDays,'time',L('타임머신','Time machine','タイムマシン')],
  [Search,'find',L('AI 큐레이터','AI curator','AI検索')]
 ] as const
 return <section className="wrap hub91" aria-labelledby="hubtitle">
  <div className="hubTools">{tools.map(([Icon,key,title])=><a key={key} href={link(key)}><Icon size={18} aria-hidden/>{title}<ArrowUpRight aria-hidden size={14}/></a>)}</div>
  <div className="hubTop"><h2 id="hubtitle">{L('멤버별 바로가기','Member shortcuts','メンバー別ショートカット')}</h2>
  {!!favorites.length&&<button aria-pressed={filtered} onClick={()=>toggle(!filtered)}>♡ {L('최애만','Favorites only','推しのみ')} · {favorites.length}</button>}</div>
  <div className="hubModes">{views.map(([id,name])=><button key={id} onClick={()=>select(id)} aria-pressed={mode===id}>{name}</button>)}</div>
  <div className="hubRail" key={String(filtered)}>{list.map(({id,...p})=><a key={id} href={mode==='desk'?link('desk',{member:id}):href('members',id,mode==='fan'?{source:'fan'}:undefined,mode==='objekt'?'objekt':'gallery')}>
   <img alt="" src={portrait(id)} loading="lazy" width="68" height="68"/><span>{id}</span><strong>{memberName({...p,id})}</strong>
  </a>)}</div>
 </section>
}
