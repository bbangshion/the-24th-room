import * as T from 'three'
import {bounds,type Point,limit} from './motion'

export type Companion='bed'|'sleep'|'follow'|'stay'
type Nav=ReturnType<typeof bounds>
type Camera=Point&{yaw:number;pitch:number}
type Trail=Point[]
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

// The player and Podong share a floor plan. Route only on a new target, never
// once per draw. A reachable spot beside the camera beats a point behind a desk.
export function destination(p:Camera,nav:Nav){
 const right=Math.cos(p.yaw),back=-Math.sin(p.yaw)
 for(const [side,ahead] of [[.42,1.47],[-.42,1.47],[.73,.91],[-.73,.91],[0,.84],[.88,0],[-.88,0],[0,-.91]]){
  const point={x:p.x+side*right+ahead*back,z:p.z+side*back-ahead*right}
  nav.resolve(point)
  if(dist(p,point)>.68&&nav.route(p,point).length===1)return point
 }
 return {x:p.x,z:p.z}
}
export function advance(point:Point,path:Trail,dt:number,nav:Nav){
 const aim=path[0]
 if(!aim)return 0
 const len=dist(aim,point)
 if(len<.021){path.shift();return 0}
 const amount=Math.min(1,1.35*Math.min(dt,.075)/len)
 const before={...point}
 nav.move(point,(aim.x-point.x)*amount,(aim.z-point.z)*amount)
 const moved=dist(point,before)
 if(moved<.00001&&dt>.001)path.length=0
 else if(amount===1)path.shift()
 return moved
}

// One instanced draw for the articulated plush. All geometry and materials
// belong to this room engine, including the contact shadow.
export function makePodong(scene:T.Scene){
 const group=new T.Group(),shape=new T.SphereGeometry(1,18,12)
 const plush=new T.MeshStandardMaterial({roughness:.96,metalness:0})
 const parts=new T.InstancedMesh(shape,plush,36)
 parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parts.frustumCulled=false
 const shadeShape=new T.CircleGeometry(.19,32)
 const shadeMat=new T.MeshBasicMaterial({color:0x241813,transparent:true,opacity:.22,depthWrite:false})
 const shadow=new T.Mesh(shadeShape,shadeMat)
 shadow.rotation.x=-Math.PI/2
 shadow.position.y=.017
 shadow.scale.y=.83
 group.add(shadow,parts)
 scene.add(group)
 const box=new T.Box3(),dummy=new T.Object3D(),matrix=new T.Matrix4(),head=new T.Object3D(),body=new T.Object3D()
 const color=new T.Color()
 const fur='#ce905d',cream='#ffdfae',ear='#edab87',dark='#2d1a17',wine='#923843'
 let n=0,first=true
 function piece(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:string,rz=0,rx=0){
  dummy.position.set(x,y,z)
  dummy.scale.set(w,h,d)
  dummy.rotation.set(rx,0,rz)
  dummy.updateMatrix()
  parts.setMatrixAt(n,matrix.multiplyMatrices(parent.matrix,dummy.matrix))
  if(first)parts.setColorAt(n,color.set(c))
  n++
 }
 let phase=0,affection=0,turn=0,look=0
 function pose(moving:boolean){
  n=0
  const step=moving?Math.sin(phase):0
  const bounce=moving?.023*Math.abs(Math.sin(phase)):.018*affection
  const love=affection*Math.sin(affection*4.5)
  body.position.set(0,.217+bounce,0)
  body.rotation.set(0,0,-step*.075)
  body.updateMatrix()
  piece(body,0,0,0,.13,.153,.109,fur)
  piece(body,0,-.012,.055,.099,.119,.077,cream)
  piece(body,0,-.054,-.096,.048,.048,.048,fur)
  for(const sign of [-1,1]){
   const stride=step*sign
   piece(body,sign*.081,-.145+Math.max(0,stride)*.047,.026+stride*.061,.063,.068,.079,fur,0,-stride*.44)
   piece(body,sign*.081,-.15+Math.max(0,stride)*.047,.092+stride*.061,.04,.039,.018,cream)
   piece(body,sign*.143,.003+affection*.064,-stride*.047,.049,.098,.052,fur,sign*(.32+affection*.92),stride*.47)
  }
  piece(body,0,.091,.014,.129,.039,.11,wine)
  for(const sign of [-1,1])piece(body,sign*.036,.08,.127,.047,.029,.022,wine,sign*.28)
  piece(body,0,.076,.149,.02,.021,.012,'#e1ac53')
  head.position.set(0,.448+bounce,.006)
  head.rotation.set(-.19-look*.16+love*.2,0,.21*love+.035*step)
  head.updateMatrix()
  for(const sign of [-1,1]){
   piece(head,sign*.135,.106,0,.074,.073,.05,fur)
   piece(head,sign*.135,.106,.029,.046,.045,.031,ear)
  }
  piece(head,0,0,0,.191,.157,.154,fur)
  piece(head,0,-.037,.143,.079,.055,.041,cream)
  for(const sign of [-1,1]){
   piece(head,sign*.074,.017,.141,.015,.017*(1-affection*.84),.012,dark)
   piece(head,sign*.074-.004,.021,.152,.0035,.0035,.002,'#ffeddb')
   piece(head,sign*.109,-.022,.124,.021,.012,.009,ear)
  }
  piece(head,0,-.022,.182,.023,.015,.011,dark)
  piece(head,0,-.042,.181,.003,.011,.003,dark)
  for(const sign of [-1,1])piece(head,sign*.012,-.052,.179,.014,.003,.003,dark,sign*.31)
  first=false
  parts.count=n
  parts.instanceMatrix.needsUpdate=true
  group.rotation.y=turn
  box.min.set(point.x-.21,0,point.z-.21)
  box.max.set(point.x+.21,.68,point.z+.21)
  group.position.set(point.x,.013,point.z)
 }
 const point={x:0,z:0},last={x:0,z:0}
 let path:Trail=[],changed=true,plan:Nav|undefined,wasMoving=false
 function draw(p:Camera,nav:Nav,follow:boolean,dt:number,reduced:boolean,paused:boolean){
  if(nav!==plan){
   if(!plan)Object.assign(point,destination(p,nav))
   nav.resolve(point)
   plan=nav
   path=[]
   changed=true
   turn=Math.atan2(p.x-point.x,p.z-point.z)
  }
  if(!paused&&follow&&(changed||dist(p,last)>.52)){
   const goal=destination(p,nav)
   Object.assign(last,p)
   if(dist(point,goal)>.13)path=nav.route(point,goal)
  }
  if(!follow)path=[]
  if(reduced&&path.length){Object.assign(point,path.at(-1));path=[]}
  const aim=path[0]
  const distance=aim&&!paused?advance(point,path,dt,nav):0
  const moving=distance>0
  const facing=moving?aim:p
  const angle=Math.atan2(facing.x-point.x,facing.z-point.z)
  const delta=Math.atan2(Math.sin(angle-turn),Math.cos(angle-turn))
  if(!paused)turn+=delta*(reduced?1:1-Math.exp(-12*dt))
  if(!paused)affection=reduced?0:Math.max(0,affection-dt*.82)
  phase+=distance*12
  look=limit(1.5-dist(p,point)*.45,0,1)
  const busy=!paused&&(path.length>0||moving||affection>0||(!reduced&&Math.abs(delta)>.025))
  if(first||changed||busy||wasMoving||reduced)pose(moving)
  wasMoving=busy
  changed=false
  return busy
 }
 return {draw,box,point,pet(){affection=1;changed=true},call(){changed=true},
  dispose(){group.removeFromParent();parts.dispose();shape.dispose();plush.dispose();shadeShape.dispose();shadeMat.dispose()}}
}
