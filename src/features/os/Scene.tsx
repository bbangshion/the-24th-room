import '../records/records.css'
import {timeHref} from '../records/segments'
import {Faces} from '../../components/Cast'
import {useEffect,useMemo,useRef,useState} from 'react'
import {VideoModal} from '../../components/Cards'
import {useFeed} from '../../data/DataSyncService'
import {recordText} from '../../i18n/records'
import {cueStore,readCues,parseTime,type Cue} from './cues'
import {useJson,normalize,L,num,empty,CopyLink} from './common'
export default function Scene({initial=''}:{initial?:string}){
 const videos=useFeed('videos').value.items
 const data=useJson<Cue[]>('data/os/chapters.json',[])
 const [local,set]=useState<Cue[]>([]),[q,search]=useState(''),[film,filter]=useState(initial)
 const [pick,select]=useState(''),[time,stamp]=useState('00:00'),[memo,write]=useState('')
 const [lang,language]=useState('und')
 const [issue,error]=useState(false),[signal,limit]=useState(false)
 const [active,show]=useState<Cue>(),[max,more]=useState(40)
 const idx=useMemo(()=>new Map(videos.map(v=>[v.id,v])),[videos])
 const revision=useRef(0)
 const choices=useMemo(()=>{
  const needle=normalize(film)
  const matches=(x:typeof videos[number])=>film===initial&&initial?x.id===initial:(!signal||x.kind==='signal')&&(!needle||normalize(x.id+x.title+recordText(x.title)+x.date).includes(needle))
  const options:typeof videos=[]
  for(const v of videos){
   if(matches(v))options.push(v)
   if(options.length===80)break
  }
  // A refresh can move the current film out of the first page while a file picker is open.
  const selected=idx.get(pick)
  if(selected&&matches(selected)&&!options.includes(selected))return [selected,...options.slice(0,79)]
  return options
 },[videos,idx,film,initial,signal,pick])
 const vid=choices.find(x=>x.id===pick)??choices[0]
 useEffect(()=>{
  const start=revision.current
  let active=true
  cueStore().then(rows=>{if(active&&revision.current===start)set(rows)}).catch(()=>{if(active&&revision.current===start)error(true)})
  return ()=>{active=false}
 },[])
 async function save(id:string,rows?:Cue[]){
  const turn=++revision.current
  try{const saved=await cueStore(id,rows);if(turn===revision.current){set(saved);error(false)}}
  catch{if(turn===revision.current)error(true)}
 }
 const rows=local.concat(data).filter(r=>idx.has(r.video)&&(!signal||idx.get(r.video)?.kind==='signal')&&normalize(r.text+idx.get(r.video)?.title+recordText(idx.get(r.video)?.title)).includes(normalize(q)))
 const labels={sub:L('자막','Subtitles','字幕'),chapter:L('챕터','Chapter','チャプター'),note:L('내 장면','My scene','マイシーン')}
 return <>
 <div className="osPanel"><label><input type="checkbox" checked={signal} onChange={()=>limit(!signal)}/> SIGNAL</label>
 <input type="search" className="osSearch" placeholder={L('대사 장면 제목 검색','Dialogue, scene, title','セリフ・場面・タイトル')} value={q} onChange={e=>search(e.target.value)}/>
 <p className="osHint">{L('공개 챕터와 이 기기에 저장한 자막 메모를 검색해요. 자막은 서버로 전송되지 않아요','Search published chapters and local captions or notes. Files stay on this device.','公開チャプターと端末内の字幕・メモを検索します。ファイルは送信されません')}</p>
 <details className="osFold" open={!!initial} onToggle={e=>{if(e.currentTarget.open&&vid)select(vid.id)}}><summary>{L('장면 기록 자막 파일 추가','Mark a scene or import subtitles','場面を記録・字幕を追加')}</summary>
 <input type="search" placeholder={L('영상 제목 또는 YouTube ID','Video title or YouTube ID','タイトル・YouTube ID')} value={film} onChange={e=>filter(e.target.value)}/>
 <select aria-label="YouTube" value={vid?.id??''} onChange={e=>select(e.target.value)}>{choices.map(x=><option key={x.id} value={x.id}>{recordText(x.title)} {x.id}</option>)}</select>
 {vid?<div>
 <fieldset className="recTools"><legend>{L('가져올 자막 언어','Language of your file','読み込む字幕の言語')}</legend>
 {['und','ko','en','ja','other'].map((id,i)=><label key={id}><input name="caption-language" type="radio" checked={id===lang} onChange={()=>language(id)}/>{[L('미지정','Unspecified','未指定'),'한국어','English','日本語',L('기타','Other','その他')][i]}</label>)}</fieldset>
 <label>{L('사용 권한이 있는 SRT/VTT 기존 자막 교체','Authorized SRT/VTT replaces current subtitles','利用権のあるSRT/VTT・既存の字幕を置換')}
 <input type="file" accept=".vtt,.srt" onChange={async e=>{const file=e.target.files?.[0];e.currentTarget.value="";if(file)try{select(vid.id);if(file.size>3000000)throw Error();await save(vid.id,readCues(vid.id,await file.text()).map(c=>({...c,lang})))}catch{error(true)}}}/></label>
 {local.some(x=>x.video===vid.id&&x.kind==='sub')&&<button className="osBtn" onClick={()=>save(vid.id)}>{L('이 자막 삭제','Remove subtitles','字幕を削除')}</button>}
 <div className="osActions"><input value={time} onChange={e=>stamp(e.target.value)} aria-label="mm:ss" placeholder="mm:ss"/>
 <input value={memo} onChange={e=>write(e.target.value)} maxLength={200} placeholder={L('장면 메모','Scene note','場面メモ')}/>
 <button className="osBtn" disabled={parseTime(time)<0||!memo.trim()} onClick={()=>{const id=vid.id+'-note-'+Date.now();void save(id,[{id,video:vid.id,sec:parseTime(time),text:memo.trim(),kind:'note'}]);write('')}}>{L('저장','Save','保存')}</button></div></div>:empty()}</details>
 {issue&&<p role="alert">{L('파일 형식이나 저장 공간을 확인해 주세요','Check file format or storage','形式や空き容量を確認してください')}</p>}</div>
 <p>{L('검색 가능한 구간','Indexed segments','検索できる区間')} {num(rows.length)}</p>
 {rows.slice(0,max).map(r=><div className="osLine" key={r.kind+r.id}><button onClick={()=>show(r)}>
 <Faces members={idx.get(r.video)?.members||[]}/><small>{recordText(idx.get(r.video)?.title)} {labels[r.kind]}</small>▶ {new Date(r.sec*1000).toISOString().slice(11,19)}　{r.text}</button>
 {r.kind==='chapter'&&<CopyLink url={timeHref(r.video,r.sec)}/>}
 {r.kind==='note'&&<button className="osBtn" onClick={()=>save(r.id)}>{L('삭제','Remove','削除')}</button>}</div>)}
 {rows.length>max&&<button className="osBtn" onClick={()=>more(max+40)}>{L('더 보기','More','もっと見る')}</button>}
 {active&&idx.has(active.video)&&<VideoModal video={idx.get(active.video)!} startAt={active.sec} autoPlay onClose={()=>show(undefined)}/>}
 </>
}
