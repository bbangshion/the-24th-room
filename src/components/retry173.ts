// Keep a single queue even if a whole page of Objekt thumbnails is offline.
const waiting=new Map<()=>void,number>()
let timer=0,deadline=Infinity
function schedule(){
 clearTimeout(timer)
 deadline=Infinity
 if(document.hidden||!navigator.onLine)return
 deadline=Math.min(...waiting.values())
 if(Number.isFinite(deadline))timer=window.setTimeout(run,Math.max(0,deadline-Date.now()))
}
function run(){
 if(!document.hidden&&navigator.onLine){
  const now=Date.now()+32
  waiting.forEach((at,fn)=>{if(at<=now){waiting.delete(fn);fn()}})
 }
 schedule()
}
function online(){
 waiting.forEach((_,fn)=>waiting.set(fn,0))
 run()
}
export function retryImage(fn:()=>void,attempt:number){
 if(!waiting.size){
  document.addEventListener('visibilitychange',schedule)
  window.addEventListener('online',online)
 }
 const at=attempt<2?Date.now()+1200*(1+attempt):Infinity
 waiting.set(fn,at)
 if(at<deadline)schedule()
 return ()=>{
  waiting.delete(fn)
  if(!waiting.size){
   clearTimeout(timer)
   deadline=Infinity
   document.removeEventListener('visibilitychange',schedule)
   window.removeEventListener('online',online)
  }
 }
}
