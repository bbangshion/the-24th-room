// Only the small auxiliary lists need a lookup. Main cards already carry their credits.
import {useEffect,useState} from 'react'
import {asset} from '../data/DataSyncService'
import type {MemberId} from '../data/model'
type Credits=Record<string,MemberId[]>
let pending:Promise<Credits>|undefined
export function useScreenCredits(){
 const [data,set]=useState<Credits>({})
 useEffect(()=>{
  let alive=true
  pending??=fetch(asset('data/screen-credits.json'),{cache:'no-cache'}).then(async r=>{
    if(!r.ok)throw Error()
    const rows=await r.json()
    if(!rows||typeof rows!=='object'||!Object.values(rows).every(a=>Array.isArray(a)&&a.length<=24&&a.every(m=>/^S(?:0[1-9]|1\d|2[0-4])$/.test(m))))throw Error()
    return rows as Credits
  }).catch(()=>{pending=undefined;return {}})
  pending.then(rows=>{if(alive)set(rows)})
  return ()=>{alive=false}
 },[])
 return data
}
