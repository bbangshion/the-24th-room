import {useMemo,useCallback,useEffect,useSyncExternalStore,useState} from 'react'
import {useWav} from '../../app/wavState'
import {asset,useFeed,DataSyncService} from '../../data/DataSyncService'
import {useGravityFeed} from '../../data/CompetitionFeeds'
import {useDirect182} from '../gravity/Compare182'
import {useRoll} from '../records/roll'
import {pulseJson} from '../../data/pulseSources'
import {kstDay} from '../../app/dates'
import {editionMap204} from '../media/editionMap204'
import {playKey212,parsePlays212} from './journalPlay212'
import type {Entry} from '../pulse15/metrics'
import {acknowledge,decodeInbox,events212,indexRows,polls212,reconcile,type Note,type Letter,type Inbox} from './inbox212'

const key='wav212.inbox'
function read(){
 try{return decodeInbox(localStorage.getItem(key))}catch{return decodeInbox(null)}
}
const startedAt=Date.now()
let current=read(),saved=true
const previousVisit=current.visited>0&&current.visited<startedAt?current.visited:0
const listeners=new Set<()=>void>()
const get=()=>current
function sync(e:StorageEvent){
 if(e.key!==key&&e.key!==null)return
 current=read();saved=true
 listeners.forEach(fn=>fn())
}
function subscribe(fn:()=>void){
 if(!listeners.size)window.addEventListener('storage',sync)
 listeners.add(fn)
 return ()=>{listeners.delete(fn);if(!listeners.size)window.removeEventListener('storage',sync)}
}
function publish(box:Inbox){
 if(box===current)return
 current=box
 try{localStorage.setItem(key,JSON.stringify(box));saved=true}catch{saved=false}
 listeners.forEach(fn=>fn())
}
function receive(rows:Note[]){
 if(!rows.length)return
 const now=Date.now()
 // Only refresh a source that passed its own checks. New API snapshots
 // must never erase unread entries for an unrelated origin.
 const next=reconcile(current,rows,now)
 if(next!==current)publish(next)
}
export function receiveViews(rows:Entry[]){
 const now=Date.now()
 const points:Note[]=[]
 for(const row of rows){
  const ed=editionMap204[row.id],at=Date.parse(row.at)
  if(!ed||!Number.isFinite(at)||at>now||now-at>29*86400000)continue
  points.push({kind:'mv',id:row.id,date:kstDay(new Date(at)),at,title:ed.title,ids:[],count:row.views})
 }
 receive(points)
}
const plays=()=>{
 try{return new Set(parsePlays212(localStorage.getItem(playKey212)).map(x=>x.id))}catch{return new Set<string>()}
}
export function useInbox212(){
 const box=useSyncExternalStore(subscribe,get)
 const {watched,owned}=useWav(),roll=useRoll()
 const [played,setPlay]=useState(plays)
 const latest=useFeed('latest'),gravity=useGravityFeed(),base=useDirect182()
 const [revision,refresh]=useState(0)
 const [status,setStatus]=useState<'loading'|'held'|'ok'>('loading')
 useEffect(()=>{
  if(saved)current=read()
  if(current.visited<startedAt)publish({...current,visited:startedAt})
  else listeners.forEach(fn=>fn())
  const play=()=>setPlay(plays())
  window.addEventListener('wav:plays212',play)
  window.addEventListener('storage',play)
  return ()=>{window.removeEventListener('wav:plays212',play);window.removeEventListener('storage',play)}
 },[])
 useEffect(()=>{
  let request:AbortController|undefined,disposed=false
  let checked=0
  async function load(){
   if(disposed||document.hidden||request||Date.now()-checked<30000)return
   const ctrl=request=new AbortController()
   const timeout=setTimeout(()=>ctrl.abort(),9000)
   try{
    const response=await fetch(asset('data/brief212.json'),{cache:'no-cache',credentials:'omit',signal:ctrl.signal})
    if(!response.ok)throw Error('Briefing unavailable')
    const rows=indexRows(await pulseJson(response,1350000),Date.now())
    if(!rows)throw Error('Incomplete briefing')
    if(!disposed){receive(rows);setStatus('ok')}
   }catch{if(!disposed)setStatus('held')}
   finally{clearTimeout(timeout);checked=Date.now();request=undefined}
  }
  void load()
  const clock=window.setInterval(load,60000)
  document.addEventListener('visibilitychange',load)
  window.addEventListener('online',load)
  return ()=>{disposed=true;request?.abort();clearInterval(clock);document.removeEventListener('visibilitychange',load);window.removeEventListener('online',load)}
 },[revision])
 useEffect(()=>{
  if(latest.status==='live'&&latest.value.events.length)receive(events212(latest.value.events))
 },[latest])
 useEffect(()=>{
  if(gravity.status==='live'&&gravity.value)receive(polls212(gravity.value.items,base.flatMap(x=>x.reading?[x.reading]:[]),Date.now()))
 },[gravity.status,gravity.value,base])
 const handled=useMemo(()=>new Set([...Object.keys(watched),...Object.keys(owned),...roll.ids,...played]),[watched,owned,roll.ids,played])
 const list=useMemo(()=>box.rows.filter(r=>!(['photo','objekt','video'].includes(r.kind)&&handled.has(r.id)))
    .sort((a,b)=>(b.unread??0)-(a.unread??0)||b.date.localeCompare(a.date)||b.at-a.at),[box,handled])
 const unread=useMemo(()=>list.filter(row=>row.unread),[list])
 const mark=useCallback((rows:Letter[])=>publish(acknowledge(current,rows,Date.now())),[])
 const retry=()=>{setStatus('loading');refresh(x=>x+1);DataSyncService.latest.refresh(true);gravity.retry()}
 return {previousVisit,list,unread,mark,retry,saved,box,status,retained:status==='held'||['fallback','retained'].includes(latest.status)||['unavailable','retained','fallback'].includes(gravity.status)}
}
