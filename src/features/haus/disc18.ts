import {useEffect,useRef,useState} from 'react'
import demo from '../../playback/inst/WAV-01.mp3?url'
import {L,normalize} from '../os/common'
import {recordMap, records} from './collection'
import {useMeter} from '../issues/meter18'
export type Pick18={album:string; index:number}
export const key18=(p:Pick18)=>p.album+'/'+p.index
export const studio18={album:'::studio',index:0}
export const title18=(p:Pick18)=>p.album===studio18.album?'Room 24':recordMap.get(p.album)?.tracks[p.index]?.title||''
export function validPick(album:string|undefined|null,n:unknown):Pick18{
 const r=recordMap.get(album||'')??records.at(-1)!
 const i=Number(n)
 return {album:r.id,index:Number.isInteger(i)&&r.tracks[i]?i:0}
}
export function forAlbum(album:string){
 return (recordMap.get(album)?.tracks||[]).map((_,index)=>({album,index}))
}
export function identify(album:string,file:string){
 const name=normalize(file.replace(/\.[^.]+$/,'').replace(/^\s*\d+\s*[-_. ]+/,''))
 if(!name)return
 const rows=forAlbum(album).filter(p=>[normalize(title18(p)),'triples'+normalize(title18(p))].includes(name))
 return rows.length===1?rows[0]:undefined
}
// Files never leave the origin. Fetch only the keys on entry, then one Blob per play.
type Bytes18={bytes:ArrayBuffer;type:string}
function transact(op:'keys'|'put'|'get'|'delete',key='',file?:File|Bytes18){
 return new Promise<unknown>((done,fail)=>{
  const req=indexedDB.open('the24th.audio18',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('tracks')
  req.onblocked=req.onerror=()=>fail(Error('storage'))
  req.onsuccess=()=>{
   const db=req.result
   try{
    const tx=db.transaction('tracks',op==='get'||op==='keys'?'readonly':'readwrite')
    const store=tx.objectStore('tracks')
    const task=op==='keys'?store.getAllKeys():op==='get'?store.get(key):op==='put'?store.put(file,key):store.delete(key)
    tx.oncomplete=()=>{db.close();done(task.result)}
    tx.onabort=()=>{db.close();fail(tx.error??Error('storage'))}
   }catch(err){db.close();fail(err)}
  }
 })
}
let rawAudio=false
async function library(op:'keys'|'put'|'get'|'delete',key='',file?:File){
 if(op==='put'&&file){
  // WebKit may refuse IndexedDB File/Blob values even when the origin can store bytes.
  if(!rawAudio){
   try{return await transact('put',key,file)}
   catch(err){
    if(!(err instanceof DOMException)||!['UnknownError','DataCloneError','NotSupportedError'].includes(err.name))throw err
   }
  }
  const result=await transact('put',key,{bytes:await file.arrayBuffer(),type:file.type})
  rawAudio=true
  return result
 }
 const result=await transact(op,key)
 if(op==='get'&&result&&typeof result==='object'&&'bytes' in result&&result.bytes instanceof ArrayBuffer){
  return new Blob([result.bytes],{type:'type' in result&&typeof result.type==='string'?result.type:''})
 }
 return result
}
const absent=()=>L('이 곡에 연결할 내 음원을 선택해 주세요','Choose your audio file for this track','この曲の音源を選んでください')
const failed=()=>L('재생할 수 없어요 · 다른 음원 파일을 선택해 주세요','Cannot play this file · Choose another','再生できません · 別の音源を選んでください')
const validAudio=(file:File)=>file.size>0&&file.size<=150*1024*1024&&(file.type.startsWith('audio/')||!file.type&&/\.(mp3|m4a|flac|ogg|opus|wav|aac)$/i.test(file.name))
export function usePlayer18(blocked:boolean){
 const audio=useRef<HTMLAudioElement>(null),token=useRef(0),url=useRef(''),active=useRef<Pick18|undefined>(undefined)
 const [song,set]=useState<Pick18>(),[playing,run]=useState(false),[notice,tell]=useState(''),[busy,wait]=useState(false)
 const [linked,list]=useState<string[]>([]),[stale,warn]=useState(false),[loop,repeat]=useState(false)
 const ram=useRef(new Map<string,File>()), locks=useRef(blocked), engaged=useRef(false)
 const [loaded,load]=useState(false)
 locks.current=blocked
 useMeter('song',playing)
 function pause(){
  token.current++
  audio.current?.pause()
  run(false)
 }
 function release(){
  const a=audio.current
  if(a?.hasAttribute('src')){a.pause();a.removeAttribute('src');a.load()}
  if(url.current)URL.revokeObjectURL(url.current)
  url.current=''
  active.current=undefined
 }
 function stop(){
  pause();release();set(undefined)
 }
 useEffect(()=>{
  if(!loaded)return
  let live=true
  library('keys').then(v=>{if(live)list(old=>[...new Set([...old,...(v as string[])])])}).catch(()=>{if(live)warn(true)})
  return ()=>{live=false}
 },[loaded])
 useEffect(()=>{
  const a=audio.current!
  engaged.current=true
  window.addEventListener('pagehide',pause)
  return ()=>{
   engaged.current=false;token.current++
   window.removeEventListener('pagehide',pause)
   a.pause();a.removeAttribute('src');a.load()
   if(url.current)URL.revokeObjectURL(url.current)
  }
 },[])
 useEffect(()=>{if(blocked)pause()},[blocked])
 async function start(p:Pick18,direct?:File){
  const a=audio.current
  if(!a||locks.current||!engaged.current)return
  const serial=++token.current,k=key18(p)
  tell('')
  try{
   if(!direct&&active.current&&key18(active.current)===k&&!a.error){
    if(!a.paused){pause();return}
    if(a.ended)a.currentTime=0
   }else{
    const sample=p.album===studio18.album
    const file=sample?null:direct||ram.current.get(k)||await library('get',k)
    if(serial!==token.current||locks.current||!engaged.current)return
    if(!sample&&!(file instanceof Blob)){
     list(prev=>prev.filter(s=>s!==k));tell(absent());return
    }
    release()
    url.current=file instanceof Blob?URL.createObjectURL(file):''
    a.src=sample?demo:url.current;active.current=p;set(p)
   }
   await a.play()
  }catch(e){
   if(serial===token.current)tell(e instanceof Error&&e.name==='NotAllowedError'?L('재생 버튼을 한 번 더 눌러 주세요','Tap play to start','もう一度再生を押してください'):failed())
  }
 }
 function skip(by:number,auto=false){
  const cur=active.current
  if(!cur)return
  const pool=forAlbum(cur.album).filter(r=>linked.includes(key18(r)))
  if(!pool.length)return
  const i=pool.findIndex(r=>r.index===cur.index)
  if(auto&&(i<0||i===pool.length-1))return
  void start(pool[(i+by+pool.length)%pool.length])
 }
 async function connect(p:Pick18,files:File[],batch=false){
  if(!files.length||busy)return
  wait(true);tell('')
  const next=new Set(linked)
  let count=0
  for(const file of files.slice(0,100)){
   if(!validAudio(file))continue
   const dest=batch?identify(p.album,file.name):p
   if(!dest||batch&&next.has(key18(dest)))continue
   const id=key18(dest)
   if(!batch)void start(dest,file)
   next.add(id);list(old=>old.includes(id)?old:[...old,id])
   try{await library('put',id,file);ram.current.delete(id)}
   catch{ram.current.set(id,file);warn(true)}
   count++
  }
  wait(false)
  if(batch)tell(L('새로 연결한 곡','New matches','新規登録')+'  '+count+' / '+files.length)
  else if(!count)tell(L('150 MB 이하의 음원 파일을 선택해 주세요','Select an audio file up to 150 MB','150 MB 以下の音源を選んでください'))
 }
 async function remove(p:Pick18){
  const k=key18(p)
  if(busy)return
  wait(true);tell('')
  if(active.current&&key18(active.current)===k)stop()
  else token.current++
  try{await library('delete',k)}catch{if(!ram.current.has(k)){tell(L('연결 해제 실패','Could not remove file','削除できません'));wait(false);return}}
  ram.current.delete(k);list(v=>v.filter(x=>x!==k));wait(false)
 }
 const props={ref:audio,preload:'none',loop,onPlaying:()=>{if(locks.current)pause();else if(audio.current&&!audio.current.paused)run(true)},onPause:()=>run(false),onWaiting:()=>run(false),onSeeking:()=>run(false),onSeeked:()=>run(!!audio.current&&!audio.current.paused&&audio.current.readyState>=3),onEnded:()=>{run(false);skip(1,true)},onError:()=>{if(audio.current?.hasAttribute('src')){run(false);tell(failed())}}}
 return {props,song,playing,loop,repeat,linked,notice,tell,busy,stale,start,pause,stop,skip,connect,remove,load}
}
export type Player18=ReturnType<typeof usePlayer18>
