import {L} from '../os/common'
import {nameFor} from '../../i18n/records'
import {suites} from './MemberSuite'
import {emblems} from './signature176'
const rooms=Array.from(suites.values())
export function Tour176({seen,here,open}:{seen:string[];here?:string;open:(id:string)=>void}){
 const index=rooms.findIndex(t=>t.memberId===here)
 const next=(n:number)=>rooms[(index+n+rooms.length)%rooms.length].memberId
 const first=Array.from({length:rooms.length},(_,i)=>next(i+1)).find(id=>!seen.includes(id))
 return <section className="tour176">
   <div className="tourHead176"><small>{L('다녀온 방','Rooms visited','訪れた部屋')}</small><strong>{seen.length} / {rooms.length}</strong></div>
   <progress value={seen.length} max={rooms.length}/>
   <div className="hsRow">
    {index>=0&&<><button onClick={()=>open(next(-1))}>← {L('이전 방','Previous','前の部屋')}</button>
     <button onClick={()=>open(next(1))}>{L('다음 방','Next','次の部屋')} →</button></>}
    {first?<button onClick={()=>open(first)}>{L('아직 안 간 방','Unvisited','未訪問')} · {first}</button>:<span>{L('모든 방을 둘러봤어요','Tour complete','全室を訪問しました')}</span>}
   </div>
   <div className="rooms176">{rooms.map(t=><button key={t.memberId} data-suite-id={t.memberId} aria-current={here===t.memberId?'location':undefined}
     onClick={()=>open(t.memberId)} title={L(t.prop,t.object,t.object)}>
     <svg viewBox="0 0 60 60" aria-hidden="true" style={{color:t.color}}><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" fill="none" d={emblems[t.object]}/></svg>
     <small>{t.memberId}{seen.includes(t.memberId)?' ✓':''}</small><span>{nameFor(t.memberId)}</span>
    </button>)}</div>
 </section>
}
