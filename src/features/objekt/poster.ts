import type {Objekt} from '../../data/model'
import {media} from '../../data/DataSyncService'
import {nameFor} from '../../i18n/records'
async function photo(row:Objekt){
 for(const path of new Set([row.image,row.high,row.original])){
  const url=media(path)
  if(!url)continue
  const image=new Image()
  image.crossOrigin='anonymous'
  const ok=await new Promise<boolean>(resolve=>{
   const timer=setTimeout(()=>resolve(false),2600)
   image.onload=()=>{clearTimeout(timer);resolve(true)}
   image.onerror=()=>{clearTimeout(timer);resolve(false)}
   image.src=url
  })
  if(ok)return image
 }
}
export async function poster(rows:Objekt[],light:boolean){
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1920
 const c=canvas.getContext('2d')!
 const images=await Promise.all(rows.map(photo))
 const missing=images.filter(x=>!x).length
 const ink=light?'#211926':'#fff7ed',accent=light?'#893864':'#ffcb93'
 const glow=c.createRadialGradient(540,600,50,540,640,1100)
 glow.addColorStop(0,light?'#fffdf8':'#593e36');glow.addColorStop(1,light?'#efdae4':'#100f14')
 c.fillStyle=glow;c.fillRect(0,0,1080,1920)
 function text(s:string,x:number,y:number,size:number,color=ink,max=970,serif=false){
 c.fillStyle=color;c.textAlign='center';c.font=(serif?'italic ':'bold ')+size+'px '+(serif?'Georgia, serif':'Arial, sans-serif');c.fillText(s,x,y,max)
 }
 function rule(y:number){c.fillStyle=accent;c.fillRect(64,y,952,2)}
 function card(i:number,x:number,y:number,w:number,h:number){
 const im=images[i]
 if(!im){
   c.fillStyle=light?'#ead3df':'#332832';c.fillRect(x-w/2,y,w,h)
   c.strokeStyle=accent;c.lineWidth=2;c.strokeRect(x-w/2+12,y+12,w-24,h-24)
   text(rows[i].members[0],x,y+h*.28,w*.13,accent,w*.9,true)
   text(rows[i].serial,x,y+h*.55,w*.26,ink,w*.88,true)
   text(rows[i].season,x,y+h*.76,w*.085,accent,w*.89)
   return
 }
 const r=Math.min(w/im.width,h/im.height)
 const a=im.width*r,b=im.height*r
 c.save();c.shadowColor='#0005';c.shadowBlur=32;c.shadowOffsetY=16
 c.drawImage(im,x-a/2,y+(h-b)/2,a,b);c.restore()
 }
 text('T H E    2 4 T H    P L A T F O R M',540,99,28,accent)
 rule(136);text('My Objekt Top 4',540,249,106,ink,960,true)
 text('01    /    WINNER',540,323,34,accent)
 card(0,540,359,530,755)
 const label=(i:number)=>rows[i].season+'   '+rows[i].serial
 text(rows[0].members[0]+'   '+nameFor(rows[0].members[0]),540,1186,52)
 text(label(0),540,1236,34,accent)
 for(let i=1;i<4;i++){
 const x=540+(i-2)*322
 text('0'+(i+1),x,1316,49,accent,260,true)
 card(i,x,1340,247,348)
 text(nameFor(rows[i].members[0]),x,1738,34,ink,298)
 text(label(i),x,1783,28,accent,303)
 }
 rule(1823);text('OBJEKT WORLD CUP     /     tripleS     /     @bbangshion',540,1877,27,ink)
 const file=await new Promise<File>((resolve,reject)=>canvas.toBlob(b=>b?resolve(new File([b],'Objekt-Top4-'+rows[0].id+'.png',{type:'image/png'})):reject()))
 return {file,missing}
}
