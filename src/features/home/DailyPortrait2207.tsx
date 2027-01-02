import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {asset} from '../../data/DataSyncService'
import {currentPortrait} from '../../data/currentPortrait'
import type {Member} from '../../data/model'
import {LazyImage} from '../../components/ui'
import {L} from '../../i18n/inline183'
import {href} from '../../app/routes'
import {albumPortrait,focusPoint} from '../members/portraitSet205'
import './dailyPortrait2207.css'

const dwell=5000
const motion='(prefers-reduced-motion: reduce)'
const pad=(n:number)=>String(n).padStart(2,'0')
// Preserve each subject in the narrow daily frame and the wide anniversary spread.
const horizontal:Record<string,number>={
  '1-1':43,'1-2':80,'3-1':58,'5-2':43,'6-2':62,'8-2':58,'9-2':10,'9-3':42,
  '11-1':39,'11-2':45,'11-3':35,'12-1':28,'12-2':56,'12-3':57,'13-1':35,
  '13-2':46,'14-1':33,'15-1':50,'15-3':44,'16-3':92,'21-3':29,'24-2':58
}
const vertical:Record<string,number>={
  '2-1':16,'2-2':3,'4-1':31,'4-2':0,'5-1':0,'6-1':31,'7-1':30,'7-3':0,
  '8-1':39,'8-3':0,'14-2':9,'15-2':18,'16-1':43,'16-2':9,'17-3':14,'18-2':10,
  '19-1':33,'19-2':0,'20-1':35,'20-2':6,'21-1':3,'21-2':1,'22-1':39,'23-1':44,'24-1':29
}
type Status='pending'|'ready'|'failed'

export function DailyPortrait2207({member,first,label,blocked}:{
  member:Member;first:number;label:string;blocked:boolean
}){
  const root=useRef<HTMLDivElement>(null)
  const touch=useRef<{x:number;y:number}|null>(null)
  const suppressClick=useRef(false)
  const [near,setNear]=useState(false)
  const [visible,setVisible]=useState(false)
  const [foreground,setForeground]=useState(!document.hidden)
  const [paused,pause]=useState(()=>matchMedia(motion).matches)
  const [states,mark]=useState<Status[]>(['pending','pending','pending'])
  const [view,select]=useState({front:0,back:-1})
  useEffect(()=>{
    const node=root.current!
    const query=matchMedia(motion)
    const reduce=()=>{if(query.matches)pause(true)}
    const visibility=()=>setForeground(!document.hidden)
    query.addEventListener('change',reduce)
    document.addEventListener('visibilitychange',visibility)
    const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([e])=>{
      const here=e.isIntersecting&&e.intersectionRatio>=.12
      if(here)setNear(true)
      setVisible(here)
    },{threshold:[0,.12]}):null
    if(observer)observer.observe(node)
    else{setNear(true);setVisible(true)}
    return ()=>{
      observer?.disconnect()
      query.removeEventListener('change',reduce)
      document.removeEventListener('visibilitychange',visibility)
    }
  },[])
  const order=[first,first%3+1,(first+1)%3+1]
  const available=[0,1,2].filter(i=>states[i]!=='failed')
  const ready=available.filter(i=>states[i]==='ready')
  // Keep the original cover first even if a later photograph loads more quickly.
  const current=available.includes(view.front)?view.front:ready[0]??available[0]
  const position=ready.indexOf(current)
  const controls=position>=0&&ready.length>1
  const next=ready[(position+1)%ready.length]
  const running=controls&&visible&&foreground&&!paused&&!blocked
  useEffect(()=>{
    if(!running)return
    const timer=window.setTimeout(()=>select({front:next,back:current}),dwell)
    return ()=>window.clearTimeout(timer)
  },[running,current,next])
  const update=(i:number,value:Status)=>mark(old=>old.map((s,j)=>j===i?value:s))
  function step(direction:number){
    if(controls)select({front:ready[(position+direction+ready.length)%ready.length],back:current})
  }
  const action=paused?L('사진 자동 넘김 재생','Play slideshow','自動再生'):L('사진 자동 넘김 일시 정지','Pause slideshow','自動再生を一時停止')
  const counter=pad(available.indexOf(current)+1)+' / '+pad(available.length)
  const forward=L('다음 사진','Next photo','次の写真')
  return <div ref={root} className="photo207 album2207" data-running={running} style={{'--hold':dwell+'ms'} as CSSProperties}
    onKeyDown={event=>{
      if(!controls||event.metaKey||event.ctrlKey||event.altKey||!['ArrowLeft','ArrowRight'].includes(event.key))return
      event.preventDefault()
      event.stopPropagation()
      step(event.key==='ArrowRight'?1:-1)
    }}>
    <a className="portrait2207" href={href('members',member.id)} aria-label={label}
      onPointerDown={()=>{suppressClick.current=false}}
      onTouchStart={event=>{
        suppressClick.current=false
        const point=event.touches[0]
        touch.current=event.touches.length===1?{x:point.clientX,y:point.clientY}:null
      }}
      onTouchCancel={()=>{touch.current=null}}
      onTouchEnd={event=>{
        const start=touch.current
        touch.current=null
        if(!start||!controls||event.touches.length)return
        const point=event.changedTouches[0]
        const dx=point.clientX-start.x
        if(Math.abs(dx)>32&&Math.abs(dx)>1.45*Math.abs(point.clientY-start.y)){
          suppressClick.current=true
          step(dx<0?1:-1)
        }
      }}
      onClick={event=>{
        if(suppressClick.current&&event.detail)event.preventDefault()
        suppressClick.current=false
      }}>
      {available.length?order.map((shot,i)=>{
        if((i>0&&!near&&states[0]!=='failed')||states[i]==='failed')return null
        const id=member.index+'-'+shot
        const role=current===i?'front':view.back===i?'back':'reserve'
        return <img key={shot} data-plane={role} data-shot={shot} alt="" draggable={false}
          decoding="async" loading={i?'eager':'lazy'} fetchPriority={i?'low':'auto'}
          style={{objectPosition:(horizontal[id]!=null?horizontal[id]+'%':focusPoint(member,shot))+' '+(vertical[id]??36)+'%'}}
          src={asset(albumPortrait(member,shot,true))}
          onLoad={()=>update(i,'ready')}
          onError={event=>{
            const node=event.currentTarget
            const small=asset(albumPortrait(member,shot))
            if(node.src!==small)node.src=small
            else update(i,'failed')
          }}/>
      }):<LazyImage as="span" src={currentPortrait(member.id).high} alt={member.en} label={member.id}/>}
    </a>
    {controls&&<div className="folio2207">
      <button type="button" className="index2207" title={forward} aria-label={forward+'  '+counter} onClick={()=>step(1)}>
        <span>{pad(available.indexOf(current)+1)}</span>
        <span className="rule2207" aria-hidden>{running&&<i key={current}/>}</span>
        <span>{pad(available.length)}</span>
      </button>
      <button type="button" className="hold2207" title={action} aria-label={action} onClick={()=>pause(p=>!p)}>
        {paused?L('재생','Play','再生'):<i aria-hidden/>}
      </button>
    </div>}
  </div>
}

