import { cleanText, decodeShare, encodeShare } from '../museum/model.js'
import { layouts, lights, rooms } from './copy.js'

export const ownerRE = /^(?:s(?:0[1-9]|1[0-9]|2[0-4])|group)$/
export const slugRE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const dateRE = /^\d{4}-\d{2}-\d{2}$/
export const hexRE = /^#[0-9a-fA-F]{6}$/
export const qualityModes = ['standard','high','performance','battery','reduced']
export const axes = ['member','season','class','colour','time']
export const maxSelection = 24

export function refOf(owner, slug) {
  return ownerRE.test(owner) && typeof slug === 'string' && slug.length <= 100 && slugRE.test(slug)
    ? owner+'/'+slug : null
}

export function parseRef(ref) {
  if (typeof ref !== 'string' || ref.length>106) return null
  const bits = ref.split('/')
  return bits.length===2 && refOf(...bits) ? bits : null
}

export function colourOf(value) {
  if (!hexRE.test(value || '')) return 'unknown'
  const [r,g,b]=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255)
  const high=Math.max(r,g,b), low=Math.min(r,g,b), range=high-low
  const sat=high?range/high:0
  if (high<.20) return 'black'
  if (high>.88 && range<.13) return 'white'
  if (sat<.15) return 'monochrome'
  if (high>.82 && sat<.37) return 'pastel'
  if (sat<.37) return 'muted'
  const angle=(high===r?(g-b)/range:high===g?2+(b-r)/range:4+(r-g)/range)*60
  const hue=(angle+360)%360
  if (hue<15 || hue>=345) return 'red'
  if (hue<47) return 'orange'
  if (hue<72) return 'yellow'
  if (hue<171) return 'green'
  if (hue<254) return 'blue'
  return hue<295?'violet':'pink'
}

export function inkFor(value) {
  if (!hexRE.test(value || '')) return '#f8efe1'
  const factors = [.2126,.7152,.0722]
  const luminance = [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255).reduce((sum,c,i)=>
    sum+factors[i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
  return luminance>.179 ? '#171410' : '#fffaf1'
}

export function cleanGallery(value,strict=false) {
  if (value?.v!==1 || !Array.isArray(value.works) || value.works.length>maxSelection) return null
  const works=[...new Set(value.works.filter(parseRef))]
  const title=cleanText(value.title,48), description=cleanText(value.description,116)
  if (strict && (!works.length || value.works.length!==works.length || value.title!==title || value.description!==description ||
    !Object.hasOwn(layouts,value.layout) || !Object.hasOwn(rooms,value.space) || !Object.hasOwn(lights,value.light) ||
    !['serif','sans'].includes(value.font) || !['wide','normal','narrow'].includes(value.margin) ||
    !['free','still'].includes(value.motion) || typeof value.frame!=='boolean' || !(value.music===null || typeof value.music==='string' && ownerRE.test(value.music) && value.music!=='group'))) return null
  return {v:1,works,title,description,layout:Object.hasOwn(layouts,value.layout)?value.layout:'spread',
    space:Object.hasOwn(rooms,value.space)?value.space:'white', light:Object.hasOwn(lights,value.light)?value.light:'natural',
    font:value.font==='sans'?'sans':'serif',margin:['wide','narrow'].includes(value.margin)?value.margin:'normal',
    motion:value.motion==='free'?'free':'still',frame:value.frame!==false,
    music:typeof value.music==='string' && ownerRE.test(value.music) && value.music!=='group'?value.music:null}
}
export const galleryShare = value => {
  const valid=cleanGallery(value,true)
  return valid ? encodeShare(valid) : ''
}
export const galleryFromShare = token => decodeShare(token,cleanGallery)
export const framePath = ref => parseRef(ref) ? 'objekt/frame/'+ref : 'objekt/vault'

export function kstDay(now=new Date()) {
  return new Date(now.valueOf()+9*3600000).toISOString().slice(0,10)
}

export function dateSeed(day) {
  return Math.floor(Date.parse(day+'T00:00:00Z')/86400000)
}
