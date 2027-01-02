import './InstDeck.css'
import {useEffect,useRef,useState} from 'react'
import {Select} from '../../components/ui'
import {t,useLocale} from '../../i18n/locale'
import {instrumentals,type Instrumental} from './instrumentals'
import './inst.css'
const files=import.meta.glob<string>('/src/playback/inst/*.{mp3,m4a,wav,ogg}',{eager:true,query:'?url',import:'default'})
const tracks=new Map(Object.entries(files).map(([k,v])=>[k.split('/').pop()!.split('.')[0],v]))
const choices=instrumentals.map(i=>[i.id,i.title] as const)
export default function InstDeck({track,changeTrack,stopRoomTone}:{
 track:Instrumental;changeTrack:(next:Instrumental)=>void;stopRoomTone:()=>void
}){
 const locale=useLocale()
 const L=(ko:string,en:string,ja:string)=>locale==='ja'?ja:locale==='en'?en:ko
 const [file,setFile]=useState<{url:string;name:string}>()
 const [error,fail]=useState(false)
 const [playing,play]=useState(false)
 const ref=useRef<HTMLAudioElement>(null)
 const url=file?.url??tracks.get(track.id)
 useEffect(()=>()=>{if(file)URL.revokeObjectURL(file.url)},[file])
 useEffect(()=>{
   const el=ref.current
   if(!el)return
   const hide=()=>{if(document.hidden)el.pause()}
   document.addEventListener('visibilitychange',hide)
   return ()=>{document.removeEventListener('visibilitychange',hide);el.pause();el.removeAttribute('src');el.load()}
 },[url])
 const reset=()=>{ref.current?.pause();play(false);fail(false);setFile(undefined)}
 return <section className="editorial-instrumentals wavDeck" aria-label="INST" data-active={playing}>
   <a className="button outline" href="#/home/haus/lounge?panel=deck18">{L('노래와 영상 따로 보기','Music and videos','曲と映像')}</a>
   <Select label={t('INST 곡 선택')} choices={choices} value={track.id} onChange={id=>{reset();changeTrack(instrumentals.find(i=>i.id===id)!)}}/>
   <div className="wavSleeve"><i aria-hidden="true"/><div><small>{file?'LOCAL AUDIO':track.volume?'4study4work4inst Vol.'+track.volume:'WAV ORIGINAL'}</small>
   <strong>{file?.name??track.title}</strong>
   <span>{file?L('내 기기에서만 재생','On this device only','この端末のみ'):track.volume?'tripleS':L('팬메이드 연주곡','Fan-made instrumental','ファン制作の演奏曲')}</span></div></div>
   {url?<><audio key={url} ref={ref} src={url} preload="none" loop controls onPlay={()=>{stopRoomTone();play(true);fail(false)}} onPause={()=>play(false)} onError={e=>{if(e.currentTarget.hasAttribute('src'))fail(true)}}/>
   <button className="button primary" type="button" onClick={()=>{
     const el=ref.current
     if(!el)return
     if(!el.paused){el.pause();return}
     stopRoomTone()
     if(el.error)el.load()
     void el.play().catch(()=>{if(el===ref.current)fail(true)})
   }}>{t(playing?'INST 정지':'INST 재생')}</button></>:<p>{L('이 곡의 음원 파일을 연결해 주세요','Choose your audio file to play this track','音源ファイルを選んで再生できます')}</p>}
   {error&&<p role="status">{L('다른 음원 파일을 선택해 주세요','Choose another audio file','別の音源を選んでください')}</p>}
   <label className="button outline">{L('내 음원 열기','Open audio file','音源を開く')}<input type="file" accept="audio/*" onChange={e=>{
    const f=e.target.files?.[0];if(!f)return
    reset();setFile({name:f.name,url:URL.createObjectURL(f)});e.target.value=''
   }}/></label>
   {file&&<button className="button" onClick={reset}>{L('파일 닫기','Close file','閉じる')}</button>}
 </section>
}
