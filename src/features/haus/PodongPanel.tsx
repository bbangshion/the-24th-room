import {L} from '../os/common'
import type {Companion} from './podong176'
export function PodongPanel({mode,change,held,pet,remote}:{
 remote:boolean;mode:Companion;held:boolean;pet:number;change:(v:Companion|'away'|'pet'|'look')=>void
}){
 const asleep=mode==='sleep'
 const action=(!held?L('보관함에서 쉬는 중','In storage','収納中'):asleep?L('침대에서 쿨쿨','Asleep in bed','ベッドでお昼寝'):mode==='bed'?L('침대에서 쉬는 중','Resting in bed','ベッドで休憩中'):remote?L('다른 방에서 기다리는 중','Waiting in another room','別の部屋で待っています'):mode==='stay'?L('여기서 기다릴게','Waiting here','ここで待ってる'):L('같이 걷는 중','Walking together','お散歩中'))
 return <section className="bear176">
  <div className="plush176">
   <svg viewBox="0 0 150 128" aria-hidden="true">
    <ellipse cx="74" cy="119" rx="55" ry="6" fill="#1a120f" opacity=".34"/>
    <g fill="#b77b4c">
     <ellipse cx="75" cy="87" rx="32" ry="32"/><ellipse cx="75" cy="92" rx="21" ry="24" fill="#efc38f"/>
     <circle cx="40" cy="28" r="18"/><circle cx="110" cy="28" r="18"/>
     <circle cx="40" cy="28" r="11" fill="#e3a88b"/><circle cx="110" cy="28" r="11" fill="#e3a88b"/>
     <ellipse cx="75" cy="51" rx="45" ry="36" fill="#d99865"/>
     {[47,103].map((x,i)=><g key={i}>
       <circle cx={x} cy="105" r="17"/><circle cx={x} cy="105" r="11" fill="#efc38f"/>
       {asleep?<path d={'M'+(x+(i?-16:4))+' 48q6 6 12 0'} fill="none" stroke="#3a2019" strokeWidth="3" strokeLinecap="round"/>:<circle cx={x+(i?-10:10)} cy="47" r="3.9" fill="#39231c"/>}
     </g>)}
    </g>
    <ellipse cx="75" cy="61" rx="17" ry="11" fill="#ffe3b6"/><ellipse cx="75" cy="57" rx="6" ry="4" fill="#371f19"/>
    <path d="M60 82L75 88L90 82V97L75 91L60 97Z" fill="#862939"/><circle cx="75" cy="90" r="4" fill="#efbe66"/>
    {asleep&&<text x="116" y="29" fill="#f7e6bc" fontSize="16">z Z</text>}
   </svg>
   <div><small>PODONG　/　24</small><strong>{action}</strong>
   <span>{pet>0?L('쓰다듬은 횟수','Pats','なでた回数')+'　'+pet:L('포근한 작은 친구','Little companion','小さな仲間')}</span></div>
  </div>
  <div className="hsRow">
   <button aria-pressed={held&&mode==='follow'} onClick={()=>change(mode==='follow'&&held?'stay':'follow')}>{held&&mode==='follow'?L('기다려','Stay','待って'):L('따라오기','Follow me','ついてきて')}</button>
   {held&&!remote&&<button onClick={()=>change('pet')}>{L('쓰다듬기','Pet','なでる')}</button>}
   {held&&!remote&&(mode==='follow'||mode==='stay')&&<button onClick={()=>change('look')}>{L('포동이 보기','Find Podong','ポドンを見る')}</button>}
   {held&&!asleep&&<button onClick={()=>change('sleep')}>{L('재우기','Tuck in','寝かせる')}</button>}
   {(!held||mode!=='bed')&&<button onClick={()=>change('bed')}>{asleep&&held?L('깨우기','Wake up','起こす'):L('침대에 놓기','Place on bed','ベッドに置く')}</button>}
   {held&&<button onClick={()=>change('away')}>{L('보관함에 넣기','Put away','しまう')}</button>}
  </div>
  <p>{L('따라오기를 누르면 3D 공간에서 함께 걸어요　재우면 내 방 침대로 돌아가요','Podong walks with you in 3D and returns to your bed to sleep','3D 空間を一緒に歩き、眠るときは自室のベッドに戻ります')}</p>
 </section>
}
