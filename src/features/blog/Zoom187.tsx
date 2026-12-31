import {useEffect,useRef,useState} from 'react'
import type {PointerEvent as PointEvent} from 'react'
import {ZoomIn,ZoomOut,Maximize2,Minimize2,RotateCcw} from 'lucide-react'
import {L} from '../../i18n/inline183'
import {t} from '../../i18n/locale'

type Point={x:number;y:number}
type View=Point&{k:number}
const identity={x:0,y:0,k:1}
const clamp=(v:number,bound:number)=>Math.min(bound,Math.max(v,-bound))
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const mid=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
type Props={url:string;title:string;step:(delta:number)=>void;wide:boolean;expand:()=>void}

export function Zoom187({url,title,step,wide,expand}:Props){
  const [state,setState]=useState<'pending'|'ready'|'error'>('pending')
  const [attempt,retry]=useState(0)
  const [view,setView]=useState<View>(identity)
  const stage=useRef<HTMLDivElement>(null)
  const img=useRef<HTMLImageElement>(null)
  const touches=useRef(new Map<number,Point>())
  const start=useRef<Point|null>(null)
  function bounds(next:View){
    const el=img.current
    if(!el?.naturalWidth||next.k<=1)return identity
    const scale=Math.min(el.clientWidth/el.naturalWidth,el.clientHeight/el.naturalHeight)*next.k
    return {k:next.k,x:clamp(next.x,Math.max(0,(el.naturalWidth*scale-el.clientWidth)/2)),
      y:clamp(next.y,Math.max(0,(el.naturalHeight*scale-el.clientHeight)/2))}
  }
  function zoom(by:number,origin={x:0,y:0},dest=origin){
    setView(old=>{
      const k=Math.max(1,Math.min(4,old.k*by))
      return bounds({k,x:dest.x+(old.x-origin.x)*k/old.k,y:dest.y+(old.y-origin.y)*k/old.k})
    })
  }
  useEffect(()=>{
    const el=stage.current
    if(!el||!('ResizeObserver' in window))return
    const resize=new ResizeObserver(()=>setView(old=>bounds(old)))
    resize.observe(el)
    return ()=>resize.disconnect()
  },[])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='+'||e.key==='=')zoom(1.5)
      else if(e.key==='-')zoom(1/1.5)
      else if(e.key==='0')setView(identity)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  function point(e:Pick<PointEvent,'clientX'|'clientY'|'currentTarget'>){
    const box=e.currentTarget.getBoundingClientRect()
    return {x:e.clientX-box.x-box.width/2,y:e.clientY-box.y-box.height/2}
  }
  function down(e:PointEvent<HTMLDivElement>){
    if(e.button!==0||state!=='ready'||touches.current.size>=2)return
    const p=point(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.current.set(e.pointerId,p)
    start.current=touches.current.size===1&&view.k===1?p:null
  }
  function move(e:PointEvent<HTMLDivElement>){
    const pointers=touches.current
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const next=point(e)
    const other=[...pointers.values()].find(p=>p!==prev)
    pointers.set(e.pointerId,next)
    if(other)zoom(distance(next,other)/Math.max(1,distance(prev,other)),mid(prev,other),mid(next,other))
    else if(!start.current)setView(v=>bounds({...v,x:v.x+next.x-prev.x,y:v.y+next.y-prev.y}))
  }
  function finish(e:PointEvent<HTMLDivElement>){
    if(!touches.current.delete(e.pointerId))return
    const p=start.current
    start.current=null
    if(!p||e.type!=='pointerup'||view.k!==1)return
    const end=point(e),dx=end.x-p.x
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(end.y-p.y)*1.4)step(dx<0?1:-1)
  }
  return <>
    <div className="blog-image" ref={stage} data-zoom={view.k>1} onPointerDown={down} onPointerMove={move}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onDoubleClick={e=>{if(view.k===1)zoom(2,point(e));else setView(identity)}}>
      {state==='pending'&&<span role="status">{t('사진을 불러오는 중')}</span>}
      {state==='error'?<span role="status">{t('공식 글에서 사진을 확인해 주세요')}
        <button className="retry187" onClick={()=>{setState('pending');retry(n=>n+1)}}>{t('다시 불러오기')}</button></span>:
        <img key={attempt} ref={img} src={url} draggable={false} decoding="async" alt={title}
          referrerPolicy="no-referrer" onError={()=>setState('error')} onLoad={()=>setState('ready')}
          data-loaded={state==='ready'} style={{transform:'translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.k+')'}}/>}
    </div>
    <div className="zoom187">
      <button disabled={state!=='ready'||view.k<=1} aria-label={L('축소','Zoom out','縮小')} onClick={()=>zoom(1/1.5)}><ZoomOut/></button>
      <button className="reset187" aria-label={L('확대 초기화','Reset zoom','倍率をリセット')} onClick={()=>setView(identity)}>
        {Math.round(view.k*100)}%{view.k>1&&<RotateCcw size={12}/>}
      </button>
      <button disabled={state!=='ready'||view.k>=4} aria-label={L('확대','Zoom in','拡大')} onClick={()=>zoom(1.5)}><ZoomIn/></button>
      <button aria-label={wide?L('전체화면 나가기','Exit fullscreen','全画面を終了'):L('전체화면','Fullscreen','全画面')} onClick={expand}>
        {wide?<Minimize2/>:<Maximize2/>}
      </button>
    </div>
  </>
}
