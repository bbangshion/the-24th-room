import { wording } from '../../i18n/wording.js'
import { currentPortrait } from '../../data/currentPortrait'
import {useEffect,useMemo,useRef,useState} from 'react'
import * as T from 'three'
import {members,memberIndex} from '../../data/catalog'
import {useFeed} from '../../data/DataSyncService'
import {nameFor,recordText} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {flagRoom,useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import {L,link,portrait,normalize,MemberSelect,empty,CopyLink} from './common'

type Props={ar:boolean;member:MemberId;query:URLSearchParams}
function Hall({ids,first}:{ids:MemberId[];first:MemberId}){
 const [i,set]=useState(Math.max(0,ids.indexOf(first)))
 const box=useRef<HTMLDivElement>(null), drag=useRef(0)
 const [lost,fail]=useState(false)
 const turn=useRef((_:number)=>{})
 const wav=useWav(),id=ids[i],credit=currentPortrait(id)
 const step=(d:number)=>set(n=>(n+d+ids.length)%ids.length)
 useEffect(()=>{
  const el=box.current!
  let renderer:T.WebGLRenderer
  try{renderer=new T.WebGLRenderer({antialias:true})}catch{fail(true);return}
  const cam=new T.PerspectiveCamera(33,1,.05,45)
  const scene=new T.Scene(),loader=new T.TextureLoader()
  const cleanup:(()=>void)[]=[]
  const radius=Math.max(5,ids.length*.41),ring=2*Math.PI/ids.length
  let angle=i*ring,goal=angle,raf=0,done=false
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  scene.background=new T.Color(0x211f20)
  cam.position.y=1.9
  el.appendChild(renderer.domElement)
  const paint=()=>{
   raf=0
   angle+=(goal-angle)*.15
   if(Math.abs(angle-goal)<.0005)angle=goal
   else raf=requestAnimationFrame(paint)
   cam.rotation.y=-angle
   renderer.render(scene,cam)
  }
  function redraw(){if(!done&&!raf)raf=requestAnimationFrame(paint)}
  turn.current=n=>{
   const d=n*ring-angle
   goal=angle+Math.atan2(Math.sin(d),Math.cos(d))
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)angle=goal
   redraw()
  }
  const size=()=>{
   const {clientWidth:w,clientHeight:h}=el
   if(!h||!w)return
   renderer.setSize(w,h);cam.aspect=w/h;cam.fov=2*Math.atan(Math.max(2.4,1.45/cam.aspect)/radius)*180/Math.PI
   cam.updateProjectionMatrix();redraw()
  }
  const obs=new ResizeObserver(size);obs.observe(el);size()
  const plane=(w:number,h:number,color:number,basic=false)=>{
   const geo=new T.PlaneGeometry(w,h)
   const mat=basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.68})
   const mesh=new T.Mesh(geo,mat)
   cleanup.push(()=>{geo.dispose();mat.dispose()});scene.add(mesh)
   return mesh
  }
  plane(36,36,0x574d46).rotation.x=-Math.PI/2
  const ceil=plane(36,36,0x38312e);ceil.rotation.x=Math.PI/2;ceil.position.y=4.1
  scene.add(new T.HemisphereLight(0xfff3de,0xe6dacc,1.25))
  const light=new T.PointLight(0xffdab6,110);light.position.set(0,3,0);scene.add(light)
  ids.forEach((m,j)=>{
   const a=ring*j
   const place=(mesh:T.Mesh,r:number,y:number)=>{mesh.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);mesh.rotation.y=-a;return mesh}
   if(ids.length>4)place(plane(2*(radius+.17)*Math.tan(ring/2)+.02,4.2,0x3e3935),radius+.15,2.05)
   place(plane(2.17,2.91,0xae936e),radius+.09,1.9)
   place(plane(2.12,2.86,0xf1e9d9),radius+.06,1.9)
   place(plane(1.7,.022,0xffedca,true),radius,3.64)
   const art=place(plane(1.98,2.72,0xffffff,true),radius,1.9)
   const texture=loader.load(portrait(m),tex=>{
    if(done)return
    tex.colorSpace=T.SRGBColorSpace
    const ratio=tex.image.width/tex.image.height/(1.98/2.72)
    tex.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio))
    tex.offset.set((1-tex.repeat.x)/2,(1-tex.repeat.y)/2)
    const mat=art.material as T.MeshBasicMaterial;mat.map=tex;mat.needsUpdate=true;redraw()
   },undefined,()=>{if(!done)fail(true)})
   cleanup.push(()=>texture.dispose())
  })
  return ()=>{done=true;obs.disconnect();cancelAnimationFrame(raf);cleanup.forEach(fn=>fn());renderer.dispose();renderer.domElement.remove()}
 },[ids])
 useEffect(()=>turn.current(i),[i])
 return <>
 <div className="osHall" tabIndex={0} role="group" aria-label={L('좌우 키 또는 스와이프','Arrow keys or swipe','矢印またはスワイプ')}
 onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}}}
 onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerUp={e=>{const dx=e.clientX-drag.current;if(Math.abs(dx)>36)step(dx<0?1:-1)}}>
 <div ref={box} hidden={lost}/>{lost&&<img src={portrait(id)} alt={nameFor(id)}/>}</div>
 <div className="osBetween"><div className="osActions"><button className="osBtn" onClick={()=>step(-1)}></button>
 <strong aria-live="polite">{i+1} / {ids.length} {nameFor(id)}</strong><button className="osBtn" onClick={()=>step(1)}> – </button></div>
 <div className="osActions"><button className="osBtn" disabled={!!wav.stamps[id]} onClick={()=>flagRoom(id,true)}>{wav.stamps[id]?'✓ ':''}{L('도장 찍기','Stamp','スタンプ')}</button>
 <a className="osBtn" href={href('exhibition',id)}>{L('전시실 입장','Visit room','展示室へ')}</a><a className="osBtn" href={link('desk',{member:id})}>WAV OS</a></div></div>
 <a className="text-link" href={credit.source} target="_blank" rel="noreferrer">{credit.credit}</a>
 {lost&&<p>{L('WebGL을 사용할 수 없어 사진으로 표시해요','Showing photos without WebGL','WebGLを利用できないため写真で表示')}</p>}</>
}
function Camera({src,title}:{src:string;title:string}){
 const video=useRef<HTMLVideoElement>(null),stage=useRef<HTMLDivElement>(null)
 const [size,zoom]=useState(42),[pos,at]=useState([50,50])
 const [error,set]=useState(false)
 useEffect(()=>{
  let closed=false,stream:MediaStream|undefined
  async function open(){
   try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
    if(closed){stream.getTracks().forEach(t=>t.stop());return}
    video.current!.srcObject=stream;await video.current!.play()
   }catch{stream?.getTracks().forEach(t=>t.stop());if(!closed)set(true)}
  }
  void open()
  return ()=>{closed=true;stream?.getTracks().forEach(t=>t.stop())}
 },[])
 return <>{error?<p role="alert">{L('카메라 권한과 HTTPS 연결을 확인하세요','Check camera permission and HTTPS','カメラの権限とHTTPSを確認してください')}</p>:<>
 <div className="osCamera" ref={stage} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{
  if(!e.currentTarget.hasPointerCapture(e.pointerId))return
  const b=stage.current!.getBoundingClientRect()
  at([Math.min(90,Math.max(10,100*(e.clientX-b.left)/b.width)),Math.min(90,Math.max(10,100*(e.clientY-b.top)/b.height))])
 }}>
 <video ref={video} playsInline muted/><img draggable={false} src={src} alt={title} style={{width:size+'%',left:pos[0]+'%',top:pos[1]+'%'}}/></div>
 <input type="range" aria-label="Zoom" min={12} max={85} value={size} onChange={e=>zoom(+e.target.value)}/>
 <p>{L('카드를 드래그하세요 카메라 위 합성으로 표면을 추적하지 않아요','Drag to place Camera overlay without plane tracking','ドラッグして配置。平面追跡なしのカメラ合成です')}</p></>}</>
}
function Viewer({member,query}:Props){
 const {objekts}=useFeed('archive').value
 const [q,set]=useState(''),[who,filter]=useState<MemberId|''>(''),[id,pick]=useState(query.get('card')||'')
 const [flip,reverse]=useState(false),[cam,open]=useState(false),[xr,allow]=useState(false),[msg,say]=useState('')
 const session=useRef<XRSession|null>(null)
 const [max,more]=useState(60)
 const cards=useMemo(()=>objekts.filter(x=>x.image&&(!who||x.members.includes(who))&&normalize(x.id+x.title+x.klass+x.members.map(m=>nameFor(m)).join(' ')).includes(normalize(q))),[objekts,q,who])
 const card=id?cards.find(x=>x.id===id):cards.find(x=>x.members.includes(member))??cards[0]
 useEffect(()=>{if(!card){open(false);reverse(false)}},[card])
 const controls=<div className="osActions"><MemberSelect all id={who} onChange={v=>{filter(v);pick('');more(60);reverse(false)}}/>
 <input type="search" value={q} onChange={e=>{set(e.target.value);pick('');more(60);reverse(false)}} placeholder={L('멤버 시즌 번호 클래스','Member Season No. Class','メンバー・シーズン・番号・クラス')}/></div>
 useEffect(()=>{
  navigator.xr?.isSessionSupported('immersive-ar').then(allow).catch(()=>{})
  const stop=()=>{if(document.hidden)open(false)}
  document.addEventListener('visibilitychange',stop)
  return ()=>{document.removeEventListener('visibilitychange',stop);void session.current?.end().catch(()=>{})}
 },[])
 if(!card)return <>{controls}<p>{empty()}</p>{id&&<button className="osBtn" onClick={()=>pick('')}>{L('전체 카드','All cards','すべてのカード')}</button>}</>
 const src=(flip&&card.back)||card.image!
 async function enter(){
  let active:XRSession|undefined,renderer:T.WebGLRenderer|undefined,texture:T.Texture|undefined
  const geometry=new T.PlaneGeometry(.12,.172),material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true})
  const dispose=()=>{session.current=null;renderer?.setAnimationLoop(null);renderer?.dispose();texture?.dispose();geometry.dispose();material.dispose()}
  try{
   active=await navigator.xr!.requestSession('immersive-ar')
   session.current=active
   active.addEventListener('end',dispose,{once:true})
   renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.xr.enabled=true
   renderer.xr.setReferenceSpaceType('local')
   await renderer.xr.setSession(active)
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.01,10)
   texture=await new T.TextureLoader().loadAsync(src)
   if(!session.current){texture.dispose();return}
   texture.colorSpace=T.SRGBColorSpace;material.map=texture
   const mesh=new T.Mesh(geometry,material);mesh.position.set(0,0,-.45);scene.add(mesh)
   active.addEventListener('select',()=>{const cam=renderer!.xr.getCamera();mesh.position.set(0,0,-.45).applyMatrix4(cam.matrixWorld);mesh.quaternion.copy(cam.quaternion)})
   renderer.setAnimationLoop(()=>renderer?.render(scene,camera))
  }catch{if(active)await active.end().catch(dispose);else dispose();say(L('AR을 열 수 없어요 카메라 합성을 이용해 보세요','AR unavailable Try camera overlay','ARを開始できません。カメラ合成をお試しください'))}
 }
 return <div className="osDuo">
 <div>{cam?<Camera src={src} title={wording(card.title)}/>:<div className="osCard"><img src={src} alt={wording(card.title)}/></div>}
 <div className="osActions"><button className="osBtn" aria-pressed={cam} onClick={()=>open(!cam)}>{cam?L('카메라 끄기','Stop camera','カメラ停止'):L('카메라 합성','Camera overlay','カメラ合成')}</button>
 {xr&&!cam&&<button className="osBtn" onClick={enter}>WebXR AR</button>}
 {card.back&&<button className="osBtn" onClick={()=>reverse(!flip)}>↻ {L('뒤집기','Flip','裏返す')}</button>}</div>
 <p>{msg||(xr?L('AR에서 탭하면 앞에 배치돼요','Tap to recenter in AR','ARでタップして再配置'):L('이 브라우저에서 공간 AR 미지원','Spatial AR unavailable here','空間AR非対応'))}</p></div>
 <article className="osPanel"><div className="osTiny">{card.klass} {card.season}</div><h2>{recordText(card.title)}</h2>
 <div className="osActions"><CopyLink url={new URL(link('ar',{card:card.id}),location.href).href}/><a href={card.source} target="_blank" rel="noreferrer">Objekt.top</a></div>
 {controls}
 <div className="osList">{cards.slice(0,max).map(x=><button key={x.id} className="osLine" aria-pressed={x===card} onClick={()=>{reverse(false);pick(x.id)}}>{wording(x.title)}</button>)}
 {cards.length>max&&<button className="osBtn" onClick={()=>more(max+60)}>{L('더 보기','More','もっと見る')}</button>}</div></article></div>
}
export default function Gallery(props:Props){
 const rooms=props.query.get('rooms')
 const ids=useMemo(()=>Array.from(new Set((rooms?.split(',') as MemberId[]||[]).filter(x=>memberIndex.has(x)))),[rooms])
 const order=useMemo(()=>ids.length?ids:members.map(m=>m.id),[ids])
 return props.ar?<Viewer {...props}/>:<Hall key={rooms} first={ids.length&&!props.query.has('member')?ids[0]:props.member} ids={order}/>
}
