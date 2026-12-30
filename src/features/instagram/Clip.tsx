import {useEffect,useRef,useState} from 'react'
import {t,useLocale} from '../../i18n/locale'
import {availableInstagramAsset} from '../../data/instagramSchema.mjs'
import './clip.css'
const files=import.meta.glob<string>('/src/playback/reels/*.{mp4,webm}',{query:'?url',import:'default',eager:true})
export function clips(id:string,slot:number,mirror?:string,original?:string){
 const base='/src/playback/reels/'+id+(slot?'.'+slot:'')
 return [...new Set([files[base+'.mp4'],files[base+'.webm'],mirror,availableInstagramAsset(original)].filter((s):s is string=>!!s))]
}
export function Clip({urls,poster,permalink,postId,slot=0,onEmbed}:{onEmbed?:()=>void;postId?:string;slot?:number;urls:string[];poster?:string;permalink:string}){
 postId=postId||permalink.match(/\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/)?.[1]
 const [bad,skip]=useState<string[]>([])
 const [local,set]=useState('')
 const ref=useRef<HTMLVideoElement>(null)
 const locale=useLocale()
 const L=(ko:string,en:string,ja:string)=>locale==='ja'?ja:locale==='en'?en:ko
 const [backup,save]=useState('')
 const [state,status]=useState<'checking'|'empty'|'error'|'guest'|'ready'>('checking')
 const fallback=[local,...urls].find(u=>u&&!bad.includes(u))
 useEffect(()=>{
   if(fallback||!postId)return
   let live=true,rev=0,stop:(()=>void)|undefined
   import('../os/cloud').then(({service})=>{
     if(!live)return
     if(!service){status('error');return}
     const {data}=service.auth.onAuthStateChange((_event,session)=>{
       const run=++rev
       if(!live)return
       save('')
       if(!session){status('guest');return}
       status('checking')
       window.setTimeout(async()=>{
         if(!live||run!==rev)return
         try{
           const {data,error}=await service.rpc('wav15_owner_media_v1',{post_key:'instagram:'+postId})
           if(!live||run!==rev)return
           if(error||!Array.isArray(data)){status('error');return}
           const row=data.find(x=>x.kind==='VIDEO'&&x.seq===slot)
           if(!row){status('empty');return}
           const url=new URL(row.src)
           if(url.protocol!=='https:'||url.username||url.password||url.port||
              !((url.hostname==='s3.us-west-004.backblazeb2.com'&&url.pathname.startsWith('/the24tharchive-bbangshion/instagram/'))||
              (url.hostname===new URL(import.meta.env.VITE_WAV_URL).hostname.replace('.supabase.co','.storage.supabase.co')&&url.pathname.startsWith('/storage/v1/s3/wav-archive/instagram/'))))throw Error()
           save(url.href)
           status('ready')
         }catch{if(live&&run===rev)status('error')}
       },0)
     })
     stop=()=>data.subscription.unsubscribe()
   }).catch(()=>{if(live)status('error')})
   return ()=>{live=false;stop?.()}
 },[postId,slot,fallback])
 const src=fallback||(backup&&!bad.includes(backup)?backup:'')
 const message=bad.length?L('영상을 재생할 수 없어요','Playback failed','再生できません'):L('아직 연결된 영상이 없어요','No video file is linked','動画は未登録です')
 const detail=state==='checking'&&postId?L('보관 영상 확인 중…','Checking archive…','保存動画を確認中…'):
 state==='error'?L('보관 영상 조회 설정을 확인해 주세요','Check archive settings','保存動画の設定をご確認ください'):''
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
 <p role="status">{detail && state==='checking'?detail:message}</p>
 {detail&&state==='error'&&<small>{detail}</small>}
 {onEmbed&&<button type="button" className="button primary" onClick={onEmbed}>{L('Instagram 플레이어로 보기','Use Instagram player','Instagramで再生')}</button>}
 <a className="button outline" href={permalink} target="_blank" rel="noopener noreferrer">{t('원본 릴스 열기')}</a>
 <label className="button outline">{L('내 기기에서 영상 열기','Play a local video','端末の動画を開く')}<input type="file" accept="video/*" onChange={e=>{const f=e.target.files?.[0];if(f)set(URL.createObjectURL(f))}}/></label>
 </div>
}
