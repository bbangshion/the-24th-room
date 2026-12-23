import {useEffect,useRef,useState} from 'react'
import {t,useLocale} from '../../i18n/locale'
import {availableInstagramAsset} from '../../data/instagramSchema.mjs'
import './clip.css'
const files=import.meta.glob<string>('/src/playback/reels/*.{mp4,webm}',{query:'?url',import:'default',eager:true})
export function clips(id:string,slot:number,mirror?:string,original?:string){
 const base='/src/playback/reels/'+id+(slot?'.'+slot:'')
 return [...new Set([files[base+'.mp4'],files[base+'.webm'],mirror,availableInstagramAsset(original)].filter((s):s is string=>!!s))]
}
export function Clip({urls,poster,permalink}:{urls:string[];poster?:string;permalink:string}){
 const [bad,skip]=useState<string[]>([])
 const [local,set]=useState('')
 const ref=useRef<HTMLVideoElement>(null)
 const locale=useLocale()
 const L=(ko:string,en:string,ja:string)=>locale==='ja'?ja:locale==='en'?en:ko
 const src=[local,...urls].find(u=>u&&!bad.includes(u))
 useEffect(()=>()=>{if(local)URL.revokeObjectURL(local)},[local])
 useEffect(()=>{
   const el=ref.current
   if(!el||!src)return
   const pause=()=>{if(document.hidden)el.pause()}
   document.addEventListener('visibilitychange',pause)
   el.src=src
   void el.play().catch(()=>{})
   return ()=>{document.removeEventListener('visibilitychange',pause);el.pause();el.removeAttribute('src');el.load()}
 },[src])
 return src?<video key={src} className="instagram-clip" ref={ref} playsInline controls preload="metadata" poster={poster} aria-label={t('릴스 재생')} onError={e=>{if(e.currentTarget.hasAttribute('src'))skip(v=>[...v,src])}}/>:
 <div className="clipMissing">
 {poster&&<img src={poster} alt="" onError={e=>{e.currentTarget.hidden=true}}/>}
 <p role="status">{bad.length?L('영상을 재생할 수 없어요.','Playback failed.','再生できません。'):L('아직 연결된 영상이 없어요.','No video file is linked.','動画は未登録です。')}</p>
 <a className="button primary" href={permalink} target="_blank" rel="noopener noreferrer">{t('원본 릴스 열기')}</a>
 <label className="button outline">{L('내 기기에서 영상 열기','Play a local video','端末の動画を開く')}<input type="file" accept="video/*" onChange={e=>{const f=e.target.files?.[0];if(f)set(URL.createObjectURL(f))}}/></label>
 </div>
}
