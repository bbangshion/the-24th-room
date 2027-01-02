import {filmArtwork} from '../../data/albumArtwork.ts'
import type {Film196} from '../../data/musicIndex196.ts'
import type {Release} from '../../data/model.ts'
import {regionalMVs} from '../../data/pulseSources.ts'
import {mvCues201} from '../../data/mvCues201.ts'
import {guide201,duration201} from './sync201.ts'
import {check200,type Review200} from './partCheck200.ts'
import {editionMap204} from './editionMap204.ts'

export type Problem204='catalogue'|'artwork'|'timing'|'review'|'unavailable'
type Result204={issue?:Problem204;proof?:Review200}
const expected=(id:string)=>Object.hasOwn(editionMap204,id)?editionMap204[id]:undefined

// The video ID selects the binding. Never infer a language version from a shared runtime.
export function edition204(f:Film196,albums:Release[],review?:unknown,length?:number):Result204{
  const edition=expected(f.id)
  const album=albums.find(a=>a.id===f.album)
  if(!edition||!album||f.official!==true||f.unavailable||f.shortForm||edition.album!==f.album||edition.title!==f.title||
     (regionalMVs.includes(f.id)?'jp':'kr')!==edition.region)return {issue:'catalogue'}
  // Dream Drip was indexed from the official video before its track had a video field.
  if(!album.tracks.some(t=>t.title===f.title&&(t.video===f.id||(!t.video&&f.id==='eznv4iznl_w'))))return {issue:'catalogue'}
  if(filmArtwork(f)!==edition.cover)return {issue:'artwork'}
  if(length!==undefined&&(!Number.isSafeInteger(length)||Math.abs(length-(duration201(f.id)??0))>1100))return {issue:'timing'}
  if(review===undefined)return {}
  const proof=check200(f,review,length)
  return proof?{proof}:{issue:'review'}
}

export function duplicateIds204(rows:unknown){
  const seen=new Set<string>(),duplicates=new Set<string>()
  if(Array.isArray(rows))for(const row of rows)if(typeof row?.id==='string'){
    if(seen.has(row.id))duplicates.add(row.id)
    seen.add(row.id)
  }
  return duplicates
}

async function digest(bytes:ArrayBuffer){
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
}

// Check only the selected poster and estimate. Do not request player media.
export async function verifyFiles204(id:string,artwork:ArrayBuffer):Promise<Problem204|undefined>{
  const info=expected(id)
  if(!info)return 'catalogue'
  const cue=JSON.stringify([id,duration201(id),mvCues201[id]??null,guide201(id)??null])
  const [art,timing]=await Promise.all([digest(artwork),digest(new TextEncoder().encode(cue).buffer)])
  if(art!==info.art)return 'artwork'
  if(timing!==info.timing)return 'timing'
}
