import type {Layout,Spot} from './plan'
import type {Obstacle} from './motion'
// Draw only the static plan on a room change. The compass travels with the camera without another frame loop.
export function locator17(host:HTMLElement){
 const wrap=document.createElement('div'),needle=document.createElement('i')
 wrap.className='guide17';wrap.hidden=true;wrap.setAttribute('aria-hidden','true');host.append(wrap)
 let w=1,d=1, prior=''
 function layout(dims:Layout,obstacles:Obstacle[],spots:Spot[]){
  w=dims.width;d=dims.depth
  const marks=document.createDocumentFragment()
  function mark(x:number,z:number,width:number,height:number){
   const dot=document.createElement(width?'span':'b')
   dot.style.left=(x/w+.5)*100+'%'
   dot.style.top=(z/d+.5)*100+'%'
   if(width){dot.style.width=width/w*100+'%';dot.style.height=height/d*100+'%'}
   marks.append(dot)
  }
  for(const o of obstacles)mark(o.x,o.z,o.w,o.d)
  for(const s of spots)mark(s.x,s.z,0,0)
  wrap.style.aspectRatio=String(Math.max(.55,Math.min(1.7,w/d)))
  wrap.replaceChildren(marks,needle)
  prior=''
 }
 function move(p:{x:number;z:number;yaw:number},on:boolean){
  if(wrap.hidden===on)wrap.hidden=!on
  if(!on)return
  const pos=[(p.x/w+.5)*100,(p.z/d+.5)*100,-p.yaw*180/Math.PI].map(Math.round)
  const key=pos.join('/')
  if(prior===key)return
  prior=key
  needle.style.left=pos[0]+'%';needle.style.top=pos[1]+'%'
  needle.style.transform='translate(-50%,-50%) rotate('+pos[2]+'deg)'
 }
 return {layout,move,dispose(){wrap.remove()}}
}
