import LZ from 'lz-string'
import { isDay, isLevel } from '../../../supabase/functions/_shared/daily'
import type { Level } from '../../../supabase/functions/_shared/daily'

export function invite(day:string, level:Level) {
  if(!isDay(day)||!isLevel(level)) throw Error('Bad invitation')
  return 'd1-'+LZ.compressToEncodedURIComponent(day+'/'+level)
}
export function invitation(token:string|null) {
  if(!token||!/^d1-[A-Za-z0-9+$-]{4,56}$/.test(token))return
  try {
    const raw=LZ.decompressFromEncodedURIComponent(token.slice(3))
    if(!raw||raw.length>19)return
    const [day,level]=raw.split('/')
    if(isDay(day)&&isLevel(level)&&invite(day,level)===token)return {day,level}
  }catch{return}
}
