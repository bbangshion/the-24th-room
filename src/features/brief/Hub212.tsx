import {lazy,Suspense,useState} from 'react'
import {href} from '../../app/routes'
import {Heading,Modal} from '../../components/ui'
import {members} from '../../data/catalog'
import {asset} from '../../data/DataSyncService'
import type {MemberId} from '../../data/model'
import {memberName,nameFor} from '../../i18n/records'
import {L,storageWarning} from '../os/common'
import {firstLook,albumPortrait} from '../members/portraitSet205'
import {usePicks212} from './picks212'
import './hub212.css'

const Four=lazy(()=>import('./Four212'))
const Journal=lazy(()=>import('./Journal212'))
const Health=lazy(()=>import('./Health212'))
import {useSectionRail210} from '../../components/useSectionRail210'
const Brief=lazy(()=>import('./Brief212'))
const chapters=()=>[
 ['lookbook',L('나의 룩북','My lookbook','マイルックブック'),'My Lookbook'],
 ['brief',L('나의 브리핑','My briefing','お知らせ'),'WAV Briefing'],
 ['four','MY FOUR','My Four'],
 ['journal',L('감상 기록','Viewing journal','鑑賞記録'),'Viewing Journal'],
 ['health',L('자료 점검','Data status','データ確認'),'Archive Status'],
]
function Picker({picks,close}:{picks:ReturnType<typeof usePicks212>;close:()=>void}){
 const [draft,edit]=useState(picks.ids)
 const label=L('네 명 고르기','Choose four members','4人を選ぶ')
 const toggle=(id:MemberId)=>edit(draft.includes(id)?draft.filter(x=>x!==id):draft.length<4?[...draft,id]:draft)
 return <Modal className="picker212" label={label} onClose={close}>
   <p>{L('선택한 순서대로 보여드려요  한 번 더 누르면 선택이 풀려요','Members appear in selection order  Tap again to remove','選んだ順に表示します　もう一度押すと解除できます')}</p>
   <div className="pickerGrid212">{members.map(m=>{
    const position=draft.indexOf(m.id)
    return <button key={m.id} type="button" aria-label={m.id+' '+memberName(m)} aria-pressed={position!==-1} disabled={position<0&&draft.length===4} onClick={()=>toggle(m.id)}>
      <img src={asset(albumPortrait(m,firstLook[m.index-1]))} alt=""/>
      <span>{m.id}</span><strong>{memberName(m)}</strong>{position>=0&&<b>{position+1}</b>}
    </button>
   })}</div>
   <footer><strong aria-live="polite">{draft.length} / 4</strong>
    <button type="button" onClick={()=>edit([])}>{L('다시 고르기','Clear','選び直す')}</button>
    <button type="button" onClick={()=>{picks.save(null);close()}}>{L('최애와 연동','Follow favorites','お気に入りと連動')}</button>
    <button type="button" disabled={draft.length!==4} onClick={()=>{picks.save(draft);close()}}>{L('저장','Save','保存')}</button>
   </footer>
 </Modal>
}
export default function Hub212({part}:{part:string}){
 useSectionRail210(part)
 const picks=usePicks212(),{ids}=picks
 const [editing,show]=useState(false)
 const options=chapters(),title=options.find(x=>part===x[0])?.[2]||'My WAV'
 return <div className="wrap page my-page personal212">
  <Heading tag="MY WAV" title={title}>
   <a className="return212" href={href('my')}>{L('내 기록 전체','My WAV home','マイWAVへ')}</a>
  </Heading>
  <nav className="tabs route-tabs" aria-label="MY WAV">{options.map(([id,text])=><a key={id} aria-current={part===id?'page':undefined} href={href('my',id)}>{text}</a>)}</nav>
  {part!=='health'&&<div className="picked212">
    <div><b>{picks.custom?L('내가 고른 네 명','My selection','選んだ4人'):L('최애 우선','Favorites first','お気に入り優先')}</b>
    <span>{ids.map(id=>nameFor(id)).join('　')}</span></div>
    <button type="button" onClick={()=>show(true)}>{L('멤버 변경','Edit members','メンバー変更')}</button>
    {part==='four'&&<a href="./My-Four.html" onClick={()=>{try{sessionStorage.setItem('the24th.myfour.fromWav',JSON.stringify(ids))}catch{}}}>{L('기존 MY FOUR','Open classic MY FOUR','従来のMY FOUR')}</a>}
  </div>}
  {editing&&<Picker picks={picks} close={()=>show(false)}/>}
  {picks.failed&&<p role="alert">{storageWarning()}</p>}
  <Suspense fallback={<progress aria-label={title}/>}>
    {part==='four'?<Four ids={ids} onChange={picks.save}/>:part==='health'?<Health/>:part==='journal'?<Journal ids={ids}/>:<Brief ids={ids}/>}
  </Suspense>
 </div>
}
