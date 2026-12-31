import {getLocale} from './locale'
import {wording} from './wording.js'
// Apply the same house style to inline labels as dictionary copy. Keep leading spaces for suffixes.
export const L=(ko:string,en:string,ja:string)=>{
  const lang=getLocale()
  return wording(lang==='ko'?ko:lang==='en'?en:ja).replace(/[ 　]*↗[ 　]*$/u,'')
}
