import type {IntranetRoute} from './routes'
const routes=new Set('os blog desk pulse chain channel daily find time concerts scenes lens gallery build ar passport trade account profile history objekt dna catalog owned wish worldcup live gravity era schedule search badge-war signal'.split(' '))
const safe=(s?:string)=>s&&routes.has(s)?s:''
let previous=''
function log(event:string,fields:Record<string,string>){
 const w=window as Window&{gtag?:(kind:string,event:string,params:Record<string,string>)=>void}
 if((navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true||navigator.doNotTrack==='1'||typeof w.gtag!=='function')return
 try{w.gtag('event',event,{...fields,page_location:location.origin+location.pathname,page_referrer:'',transport_type:'beacon'})}catch{/* Navigation must work without analytics. */}
}
export function visit(r:IntranetRoute){
 if(r.missing||r.legacy){previous='';return}
 const member=[r.part,r.query.get('member')].find(x=>x&&/^S(0[1-9]|1\d|2[0-4])$/.test(x))||''
 const screen=[r.section,safe(r.part),safe(r.detail),r.query.get('source')==='fan'?'fan':''].filter(Boolean).join('/')
 const key=screen+':'+member
 if(key===previous)return
 previous=key
 log('wav_section_view',{wav_section:screen,...(member?{wav_member:member}:{})})
}
export function openMedia(kind:'photo'|'video'|'objekt'){
 log('wav_content_open',{wav_content_type:kind})
}
