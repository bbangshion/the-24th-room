import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { memberIndex } from '../../data/catalog'
import { asset } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { memberName } from '../../i18n/records'
import { L } from '../os/common'
import { pad } from '../issues/model'
import { pressShot, useMasters } from '../issues/weeklyArt'

type Shot = { id:MemberId; pos:number; full?:boolean; loaded?:(w:number,h:number)=>void }
export const enlarge=(n:number)=>L('사진 확대','Enlarge photo','写真を拡大')+' '+pad(n+1)

export function Print({id,pos,full,loaded}:Shot) {
  const art=pressShot(id,pos,useMasters())
  const paths=[...new Set([full?art.full:art.src,art.src,art.backup,art.backup.replace('-hd.webp','-m.webp')])]
  return <Develop key={paths.join('|')} paths={paths} title={memberName(memberIndex.get(id)!)+' '+pad(pos+1)} loaded={loaded}/>
}

function Develop({paths,title,loaded}:{paths:string[];title:string;loaded?:Shot['loaded']}) {
  const [step,set]=useState(0)
  if(!paths[step])return <span className="prNoPhoto" role="status">{L('사진을 불러오지 못했어요','Photo unavailable','写真を読み込めませんでした')}</span>
  return <img key={step} alt={title} src={asset(paths[step])} draggable={false} decoding="async"
    onLoad={({currentTarget:im})=>loaded?.(im.naturalWidth,im.naturalHeight)}
    onError={()=>{loaded?.(0,0);set(step+1)}}/>
}

type Point={x:number;y:number}
const zero={x:0,y:0,z:1}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const mid=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const clamp=(x:number,n:number)=>Math.max(-n,Math.min(n,x))

// Keep the page spread and bookmarks intact while inspecting a single master.
export function PrintGlass({id,start,count,close}:{id:MemberId;start:number;count:number;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null), stage=useRef<HTMLDivElement>(null)
  const [pos,select]=useState(start), [dims,measure]=useState([0,0])
  const [view,set]=useState(zero)
  const fingers=useRef(new Map<number,Point>()), origin=useRef<Point | undefined>(undefined), swipe=useRef(false)
  const name=memberName(memberIndex.get(id)!)
  function reset(){fingers.current.clear();swipe.current=false;set(zero)}
  useLayoutEffect(()=>{
    const d=dialog.current!
    d.showModal()
    const ro=new ResizeObserver(reset)
    ro.observe(stage.current!)
    return ()=>{ro.disconnect();d.close()}
  },[])
  function move(by:number) {
    reset()
    measure([0,0])
    select(n=>(n+by+count)%count)
  }
  function zoom(factor:number,dx=0,dy=0,at?:Point) {
    if(!dims[0]||!stage.current)return
    const {width:w,height:h,left,top}=stage.current.getBoundingClientRect()
    const fit=Math.min(w/dims[0],h/dims[1])
    const cx=at?at.x-left-w/2:0, cy=at?at.y-top-h/2:0
    set(old=>{
      const z=Math.min(4,Math.max(1,old.z*factor))
      if(z<1.015)return zero
      const k=z/old.z
      return {z,x:clamp(cx+(old.x-cx)*k+dx,Math.max(0,(dims[0]*fit*z-w)/2)),
        y:clamp(cy+(old.y-cy)*k+dy,Math.max(0,(dims[1]*fit*z-h)/2))}
    })
  }
  function touch(e:PointerEvent<HTMLDivElement>) {
    const points=fingers.current, p={x:e.clientX,y:e.clientY}
    const last=points.get(e.pointerId)
    if(e.type==='pointerdown'){
      e.currentTarget.setPointerCapture(e.pointerId)
      points.set(e.pointerId,p)
      swipe.current=points.size===1&&view.z===1
      origin.current=p
    } else if(last&&e.type==='pointermove'){
      const [a,b]=[...points.values()]
      points.set(e.pointerId,p)
      if(points.size===2) {
        const [u,v]=[...points.values()], s=mid(a,b), t=mid(u,v)
        zoom(distance(u,v)/Math.max(1,distance(a,b)),t.x-s.x,t.y-s.y,s)
      } else if(points.size===1&&view.z>1) zoom(1,p.x-last.x,p.y-last.y)
    } else if(last) {
      points.delete(e.pointerId)
      if(e.type==='pointerup'&&swipe.current&&origin.current){
        const dx=p.x-origin.current.x
        if(Math.abs(dx)>Math.max(45,Math.abs(p.y-origin.current.y)*1.3))move(dx<0?1:-1)
      }
      swipe.current=false
    }
  }
  return <dialog ref={dialog} className="prGlass" aria-label={name+' '+L('사진 보기','Photo viewer','写真を見る')}
    onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}
    onKeyDown={e=>{
      e.stopPropagation()
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
      if(e.key==='+'||e.key==='=')zoom(1.5)
      if(e.key==='-')zoom(1/1.5)
      if(e.key==='0')reset()
    }}>
    <div className="prGlassBar"><span><b>{name}</b><small>{pad(pos+1)} / {pad(count)}</small></span>
      <button onClick={close}>{L('닫기','Close','閉じる')}</button></div>
    <div className="prFocus" ref={stage} onPointerDown={touch} onPointerMove={touch} onPointerUp={touch} onPointerCancel={touch}
      onDoubleClick={e=>view.z>1?reset():zoom(2,0,0,{x:e.clientX,y:e.clientY})}>
      <div style={{transform:'translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.z+')'}}>
        <Print key={pos} id={id} pos={pos} full loaded={(w,h)=>measure([w,h])}/>
      </div>
    </div>
    <div className="prGlassFoot">
      <output aria-live="polite">{dims[0] ? dims.join(' × ') : ''}</output>
      <div className="prGlassBar">
        <button onClick={()=>move(-1)}>{L('이전','Prev','前へ')}</button>
        <div>{[1,2,3].map(n=><button key={n} disabled={!dims[0]} aria-pressed={Math.abs(view.z-n)<.01}
          onClick={()=>n===1?reset():zoom(n/view.z)}>{n}×</button>)}</div>
        <button onClick={()=>move(1)}>{L('다음','Next','次へ')}</button>
      </div>
    </div>
  </dialog>
}

