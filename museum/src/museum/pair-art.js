import { loadRoom } from '../stage.js'
import { W,H } from '../rooms/draw.js'

function polygon(c,vertices) {
  c.beginPath()
  vertices.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath()
}

function masked(c,edges,paint,parameters,scale,offset) {
  c.save()
  polygon(c,edges)
  c.clip()
  c.translate(offset[0],offset[1])
  c.scale(scale[0],scale[1])
  paint(c,parameters)
  c.restore()
}

export function paintPair(c,profile,scenes,swing=.5,flip=false,quiet=false) {
  const [left,right]=flip?[...scenes].reverse():scenes
  const [toneA,toneB]=flip?[...profile.palette].reverse():profile.palette
  const seam=450+swing*128
  const stroke = profile.style==='fold'?132:profile.style==='aperture'?82:56
  c.fillStyle='#25231e';c.fillRect(0,0,W,H)
  const values={value:swing,x:.5,y:.5,scroll:0,mobile:false}
  let sideA, sideB
  if (profile.style==='strata') {
    sideA=[[0,0],[W,0],[W,221+swing*48],[0,475]]
    sideB=[[0,488],[W,238+swing*48],[W,H],[0,H]]
  } else if (profile.style==='arc') {
    sideA=[[0,0],[seam+142,0],[seam+176,145],[seam+88,400],[seam-70,H],[0,H]]
    sideB=[[seam+156,0],[W,0],[W,H],[seam-49,H],[seam+109,411],[seam+191,145]]
  } else {
    sideA=[[0,0],[seam-stroke,0],[seam+stroke, H],[0,H]]
    sideB=[[seam-stroke+22,0],[W,0],[W,H],[seam+stroke+24,H]]
  }
  masked(c,sideA,left,values,[1,1],[0,0])
  masked(c,sideB,right,{...values,value:1-swing},[1,1],[0,0])
  c.save()
  c.globalAlpha=.4
  c.fillStyle=toneA;polygon(c,[[0,0],[seam*.55,0],[seam*.12,H],[0,H]]);c.fill()
  c.fillStyle=toneB;polygon(c,[[seam+stroke+85,0],[W,0],[W,H],[seam+stroke+168,H]]);c.fill()
  c.restore()
  c.save()
  c.strokeStyle='#d1c4ab';c.globalAlpha=.58;c.lineWidth=quiet?1.8:2.3
  for (const side of [sideA,sideB]) {polygon(c,side);c.stroke()}
  c.restore()
}

export function makePair(id) {
  return Promise.all(id.split('-').map(room=>loadRoom(room).then(scene=>scene.paint)))
}

export function drivePair(canvas,profile,signal,values,quiet) {
  let task=0,scenes
  let visible=typeof IntersectionObserver!=='function'
  function render() {
    task=0
    if (!scenes || !visible || document.hidden || signal.aborted) return
    const c=canvas.getContext('2d',{alpha:false})
    if (!c) return
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
    const {value,flip}=values()
    paintPair(c,profile,scenes,value,flip,quiet)
    canvas.dataset.rendered='true'
  }
  function redraw() {
    if (!task && visible && !signal.aborted && !document.hidden && scenes) task=requestAnimationFrame(render)
  }
  const observer=visible?null:new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if (visible) redraw()
    else {cancelAnimationFrame(task);task=0}
  })
  observer?.observe(canvas)
  signal.addEventListener('abort',()=>{observer?.disconnect();cancelAnimationFrame(task)},{once:true})
  document.addEventListener('visibilitychange',redraw,{signal})
  makePair(profile.id).then(result=>{scenes=result;redraw()}).catch(()=>{})
  return redraw
}
