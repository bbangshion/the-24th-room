// This local-only register is independent of the older, optional elapsed-time meter.
// A page opening, a thumbnail impression or a seek is never a play.
export const playKey212='wav212.play.log'
export const optKey212='wav212.play.opt'
export const playLimit212=4096
export type Play212={id:string,at:number}
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[\w-]{11}$/.test(v)
export function parsePlays212(text:string|null):Play212[]{
 const rows:unknown=text===null?[]:JSON.parse(text)
 if(!Array.isArray(rows)||rows.length>playLimit212||rows.some(x=>!x||!validId(x.id)||!Number.isSafeInteger(x.at)||x.at<1||x.at>=Date.UTC(2100,0,1)))throw Error('Play log')
 return rows.map(({id,at})=>({id,at}))
}
export function playsOn212(){
 try{return localStorage.getItem(optKey212)==='1'}catch{return false}
}
function changed(){window.dispatchEvent(new Event('wav:plays212'))}
export function setPlays212(on:boolean){
 try{localStorage.setItem(optKey212,on?'1':'0');changed();return true}catch{return false}
}
export function clearPlays212(){
 try{localStorage.removeItem(playKey212);changed();return true}catch{return false}
}
export function appendPlay212(rows:Play212[],id:string,at:number){
 // Quickly reopening the same player is a continuation, even across tabs.
 if(!validId(id)||rows.some(p=>p.id===id&&Math.abs(at-p.at)<60_000))return rows
 return [...rows.slice(1-playLimit212),{id,at}]
}
function save(id:string){
 if(!playsOn212())return
 try{
  const rows=parsePlays212(localStorage.getItem(playKey212))
  const next=appendPlay212(rows,id,Date.now())
  if(next!==rows){localStorage.setItem(playKey212,JSON.stringify(next));changed()}
 }catch{window.dispatchEvent(new Event('wav:playError212'))}
}
export function observePlay212(onPlay:()=>void){
 let elapsed=0,prior:{at:number;sec:number}|undefined,done=false
 return (sec:number|null,at:number)=>{
  if(done)return
  const last=prior
  if(sec===null||!Number.isFinite(sec)||sec<0||sec>=86400){prior=undefined;return}
  prior={at,sec}
  if(!last)return
  const wall=at-last.at,video=(sec-last.sec)*1000
  // Gaps from sleeping tabs and jumps from scrubbing do not count. At most
  // real time and at most twice the media advance (for 0.5x) are credited.
  if(wall<=0||wall>5500||video<=0||video>wall*2.25+160)return
  elapsed+=Math.min(wall,video*2)
  if(elapsed>=10_000){done=true;onPlay()}
 }
}
export function playSession212(id:string){
 if(!validId(id)||!playsOn212())return
 const observe=observePlay212(()=>save(id))
 const reset=()=>observe(null,performance.now())
 document.addEventListener('visibilitychange',reset)
 return {
  sample:(sec:number|null)=>observe(document.hidden?null:sec,performance.now()),
  close:()=>document.removeEventListener('visibilitychange',reset)
 }
}
