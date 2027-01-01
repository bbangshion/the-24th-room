export type Cue={id:string;video:string;sec:number;ms?:number;endMs?:number;text:string;kind:'sub'|'chapter'|'note';lang?:string;checkedAt?:string;pair?:string[]}
export function parseTime(s:string){
 const parts=s.trim().replace(',','.').split(':')
 if(!/^\d{1,3}:\d{2}(?::\d{2})?(?:\.\d{1,3})?$/.test(s.trim().replace(',','.'))||parts.slice(1).some(x=>+x>=60))return -1
 const t=parts.reduce((a,x)=>a*60+Number(x),0)
 return t<86400?Math.floor(t):-1
}
export function readCues(video:string,input:string):Cue[]{
 if(!/^[\w-]{11}$/.test(video)||input.length>3000000)throw Error()
 const list:Cue[]=[]
 for(const block of input.replace(/\r/g,'').split(/\n[ \t]*\n/)){
  const lines=block.split('\n')
  const i=lines.findIndex(x=>x.includes('-->'))
  if(i<0)continue
  const [start,end]=lines[i].split('-->')
  const sec=parseTime(start)
  const millis=(s:string)=>parseTime(s)<0?-1:Math.round(s.trim().replace(',','.').split(':').reduce((n,x)=>n*60+Number(x),0)*1000)
  const ms=millis(start),endMs=millis(end.trim().split(/\s/)[0])
  const text=lines.slice(i+1).join(' ').replace(/<[^>]{0,300}>/g,'').trim().slice(0,500)
  if(sec>=0&&text)list.push({video,id:video+'.'+list.length,sec,text,kind:'sub',...(endMs>ms?{ms,endMs}:{})})
  if(list.length>10000)throw Error()
 }
 if(!list.length)throw Error()
 return list
}
async function openTracks(){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
   const r=indexedDB.open('wav.os.cues',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('tracks')
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject()
 })
 return db
}
export async function memberCaptions(id:string):Promise<Cue[]>{
 const db=await openTracks()
 try{return await new Promise<Cue[]>((resolve,reject)=>{
  const tx=db.transaction('tracks','readonly')
  const store=tx.objectStore('tracks')
  const main=store.get(id),vault=store.get('15.sub.'+id)
  tx.oncomplete=()=>resolve([main.result,vault.result].filter(Array.isArray).flat())
  tx.onabort=()=>reject()
  tx.onerror=()=>reject()
 })}finally{db.close()}
}
export async function cueStore(key?:string,value?:Cue[]):Promise<Cue[]>{
 const db=await openTracks()
 try{return await new Promise<Cue[]>((resolve,reject)=>{
  const tx=db.transaction('tracks',key?'readwrite':'readonly')
  const store=tx.objectStore('tracks')
  if(key){if(value)store.put(value,key);else store.delete(key)}
  const rows=store.getAll()
  tx.oncomplete=()=>{resolve(rows.result.flat());if(key)window.dispatchEvent(new Event('wav:segments'))}
  tx.onabort=()=>reject()
  tx.onerror=()=>reject()
 })}finally{db.close()}
}
