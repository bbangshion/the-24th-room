import {useState} from 'react'
import {L} from '../os/common'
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
