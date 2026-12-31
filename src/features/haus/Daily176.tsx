import {useState} from 'react'
import {L} from '../os/common'
import {recordCover,records} from './collection'
import {wording} from '../../i18n/wording.js'
import {sound} from './foley'
import {useWav} from '../../app/wavState'
import {nameFor} from '../../i18n/records'
import {magnets} from './plan'
import {update,useHaus} from './store'

export function CoffeeBar({coffee,blend,pick,press}:{
 coffee:string;blend:number;pick:(n:number)=>void;press:()=>void
}){
 const cups=[L('에스프레소','Espresso','エスプレッソ'),L('카페라테','Caffè latte','カフェラテ'),L('모카','Mocha','モカ')]
 const [served,count]=useState(0)
 return <section className="cafe176">
  <div className="counter176" data-blend={blend} data-cup={coffee}>
    <div aria-hidden className="mug176"><i>{coffee==='ready'&&blend>0?'♥':''}</i></div>
    <div><small>HAUS　 /　 CAFÉ</small>
    <strong>{cups[blend]}</strong>
    <span aria-live="polite">{coffee==='ready'?L('한 잔이 준비됐어요','Your cup is ready','できあがりました'):coffee==='running'?L('커피 추출 중…','Brewing…','抽出中…'):L('잔을 채워 보세요','Choose your cup','一杯いかがですか')}</span>
    {served>0&&<small>№ {String(served).padStart(2,'0')}</small>}</div>
  </div>
  <div className="hsRow">{cups.map((v,i)=><button key={i} aria-pressed={blend===i} disabled={coffee!=='empty'} onClick={()=>pick(i)}>{v}</button>)}</div>
  <button className="hot" disabled={coffee==='running'} onClick={()=>{if(coffee==='empty')count(served+1);press()}}>{coffee==='ready'?L('빈 잔으로 바꾸기','Clear cup','カップを空にする'):L('커피 내리기','Brew coffee','コーヒーを淹れる')}</button>
 </section>
}

export function MagnetTools({open}:{open:(id:string)=>void}){
 const ids=magnets(useHaus().magnets),favorites=useWav().favorites
 const [undo,remember]=useState<typeof ids>()
 function arrange(next:typeof ids){
  remember(ids);update(()=>({magnets:next}));sound('frame')
 }
 return <>
  <div className="hsRow magnet176">
   <button onClick={()=>arrange([...ids.slice(1),ids[0]])}>{L('사진 한 칸씩 돌리기','Rotate photos','写真を入れ替え')}</button>
   {favorites.length>0&&<button onClick={()=>arrange(magnets([...favorites,...ids]))}>{L('최애부터 정렬','Favorites first','お気に入り順')}</button>}
   {undo&&<button onClick={()=>{update(()=>({magnets:undo}));remember(undefined)}}>{L('순서 복원','Undo order','順番を戻す')}</button>}
  </div>
  <small>{L('사진 속 멤버의 방으로','Visit their rooms','メンバーの部屋へ')}</small>
  <div className="hsRow">{ids.map(id=><button key={id} onClick={()=>open(id)}>{nameFor(id)} ↗</button>)}</div>
 </>
}

export function Deck({open,selected,choose}:{open:(id:string)=>void;selected:string;choose:(id:string)=>void}){
 const at=Math.max(0,records.findIndex(r=>r.id===selected))
 const r=records[at]
 const [track,setTrack]=useState(0)
 const current=Math.min(track,r.tracks.length-1)
 function turn(n:number){
  const item=records[(n+records.length)%records.length]
  choose(item.id);setTrack(0);sound('frame')
 }
 function next(){if(current+1>=r.tracks.length)turn(at+1);else setTrack(current+1)}
 return <section className="deck176">
  <div className="wood176">
   <button type="button" className="disc176" key={r.id+'-'+current} aria-label={L('다음 수록곡','Next track','次の曲')} onClick={next}>
    <img src={recordCover(r.id)} alt=""/>
   </button>
   <div className="tone176" aria-hidden><i style={{transform:'rotate('+(18+15*current/Math.max(1,r.tracks.length-1))+'deg)'}}/></div>
   <div className="sleeve176"><img src={recordCover(r.id)} alt=""/></div>
  </div>
  <div className="deckMeta176" aria-live="polite">
   <small>{r.date}　 /　{String(current+1).padStart(2,'0')}　—　{String(r.tracks.length).padStart(2,'0')}</small>
   <strong>{wording(r.title)}</strong>
   {current>=0&&<span>{wording(r.tracks[current].title)}</span>}
  </div>
  <div className="hsRow">
   <button aria-label={L('이전 음반','Previous album','前の作品')} onClick={()=>turn(at-1)}>←</button>
   <select aria-label={L('턴테이블 음반','Turntable album','レコード')} value={r.id} onChange={e=>turn(records.findIndex(v=>v.id===e.target.value))}>
    {records.map(v=><option key={v.id} value={v.id}>{wording(v.title)}</option>)}
   </select>
   <button aria-label={L('다음 음반','Next album','次の作品')} onClick={()=>turn(at+1)}>→</button>
  </div>
  <div className="hsRow"><button className="hot" onClick={()=>open('album-'+r.id)}>{L('수록곡과 영상 보기','Tracks and videos','収録曲と映像')}</button>
  <button onClick={next}>{L('다음 곡 정보','Next track info','次の曲の情報')}</button></div>
  <small>{L('레코드를 누르면 다음 곡 정보가 나와요　선택한 재킷은 중앙에 전시돼요','Tap the record for track info　The selected cover goes on the center shelf','レコードで次の曲の情報を確認　ジャケットは中央に飾られます')}</small>
 </section>
}
