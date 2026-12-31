import {asset} from '../../data/DataSyncService'
import {supabaseOrigin} from '../../data/archiveLive'
import {pulseJson} from '../../data/pulseSources'

export async function origin185(signal:AbortSignal,hint?:unknown){
 if(supabaseOrigin(hint))return hint
 const env=import.meta.env.VITE_WAV_URL
 if(supabaseOrigin(env))return env
 const manifest=await pulseJson(await fetch(asset('data/archive-os/current.json'),{
   signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
 }),128000)
 const base=manifest&&typeof manifest==='object'&&'pulseBase' in manifest&&manifest.pulseBase
 if(!supabaseOrigin(base))throw Error('service')
 return base
}
