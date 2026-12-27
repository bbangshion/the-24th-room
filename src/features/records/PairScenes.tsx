import {href} from '../../app/routes'
import {useState,useMemo,useDeferredValue} from 'react'
import {VideoModal,inHistory} from '../../components/Cards'
import {Faces,foreground} from '../../components/Cast'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {useWav} from '../../app/wavState'
import {nameFor,recordText} from '../../i18n/records'
import {CopyLink,L,normalize,num,storageWarning,useLocal} from '../os/common'
import {parseTime,cueStore,type Cue} from '../os/cues'
import {kstTimestamp} from '../../app/dates'
import {idFor,languages,timeLabel,timeHref,useSegments} from './segments'
import type {MemberId,Video} from '../../data/model'
import './records.css'

type Props={clips:Video[];left:MemberId;right:MemberId;year:string;choose:(value:string)=>void;years:string[]}
type Open={video:Video;sec?:number}
function Mark({item,pair,done}:{item:Open;pair:MemberId[];done:()=>void}){
 const [at,time]=useState(timeLabel(item.sec||0)),[note,write]=useState('')
 const [both,check]=useState(false),[state,set]=useState('')
 const sec=parseTime(at)
 async function save(){
  if(sec<0||(!note.trim()&&!both))return
  const id=item.video.id+'-note-'+Date.now()
  try{
   const cue:Cue={id,video:item.video.id,kind:'note',text:note.trim()||pair.map(x=>nameFor(x)).join(' × '),sec,...(both?{pair}:{})}
   await cueStore(id,[cue]);done()
  }catch{set(storageWarning())}
 }
 return <div className="recTools mark14">
 <label>{L('시작 시각','Start time','開始位置')}<input value={at} onChange={e=>time(e.target.value)} placeholder="hh:mm:ss"/></label>
 <label>{L('내 메모','My note','メモ')}<input value={note} maxLength={180} onChange={e=>write(e.target.value)}/></label>
 <label><input type="checkbox" checked={both} onChange={e=>check(e.target.checked)}/>{L('두 사람이 함께 나온 걸 직접 확인했어요','I saw both members at this time','この時点で二人の共演を確認しました')}</label>
 <button disabled={sec<0||(!note.trim()&&!both)} onClick={()=>void save()}>{L('기기에 장면 저장','Save locally','端末に保存')}</button>
 {state&&<span role="alert">{state}</span>}
 </div>
}
export default function PairScenes({clips,left,right,year,choose,years}:Props){
 const {watched}=useWav()
 const {byVideo,failed,ready}=useSegments()
 const [marks,save,issue]=useLocal<Cue[]>('scene.marks.1',[])
 const [filter,set]=useState('all'),[era,period]=useState('all'),[unseen,limit]=useState(false)
 const [q,search]=useState(''),[lang,pick]=useState('all'),[take,more]=useState(8)
 const [active,play]=useState<Open>(),[notice,say]=useState('')
 const words=useDeferredValue(q).split(/\s+/).map(normalize).filter(Boolean).slice(0,8)
 const eras=useMemo(()=>[...new Set(clips.flatMap(v=>v.era?[v.era]:[]))].sort(),[clips])
 const saved=new Set((Array.isArray(marks)?marks:[]).map(idFor))
 const confirmed=(c:Cue)=>c.kind==='note'&&c.pair?.includes(left)&&c.pair.includes(right)
 const rows=clips.flatMap(video=>{
  if((year&&!video.date?.startsWith(year))||(era!=='all'&&video.era!==era)||(unseen&&inHistory(video,watched)))return []
  const title=normalize(video.title+recordText(video.title)+(video.channel||''))
  const remaining=words.filter(w=>!title.includes(w))
  const hits=(byVideo.get(video.id)||[]).filter(c=>
    (filter==='all'||filter===c.kind||(filter==='both'&&confirmed(c))||(filter==='saved'&&saved.has(idFor(c))))&&
    (lang==='all'||(c.kind==='sub'&&(c.lang||'und')===lang))&&remaining.every(w=>normalize(c.text).includes(w)))
  if(!hits.length&&(filter!=='all'||lang!=='all'||remaining.length))return []
  return [{video,hits}]
 })
 const types:Record<string,string>={all:L('영상과 장면','Videos & moments','映像と場面'),chapter:L('공개 챕터','Public chapters','公開チャプター'),sub:L('내 자막','My subtitles','自分の字幕'),note:L('내 메모','Notes','メモ'),both:L('내가 확인한 동시 등장','Seen together by me','共演を自分で確認'),saved:L('북마크','Bookmarks','ブックマーク')}
 const total=rows.reduce((n,r)=>n+r.hits.length,0)
 return <section className="recScenes">
 <h3>{nameFor(left)} × {nameFor(right)}</h3>
 <a className="recLine" href={href('archive','photos',{member:left,with:right})}>{L('두 사람이 함께 나온 사진과 영상','Photos and videos together','2人が一緒の写真と動画')} ↗</a>
 <p className="recHint">{L('영상은 공동 태그 기준이에요. 함께 나온 순간은 재생 화면에서 시각을 적고 직접 확인해 주세요. 메모와 자막은 기기에만 저장돼요.','Shared tags apply to the whole video. Mark a time while watching to confirm a scene. Notes and subtitles stay local.','共通タグは動画単位です。再生中に時刻を記録して共演を確認できます。メモ・字幕は端末のみ。')}</p>
 <div className="recTools">
 <input type="search" maxLength={150} aria-label={L('장면 검색','Find a moment','シーン検索')} placeholder={L('영상 제목, 대사, 메모','Title, dialogue or note','タイトル、台詞、メモ')} value={q} onChange={e=>{search(e.target.value);more(8)}}/>
 <select aria-label={L('자료 구분','Record type','種類')} value={filter} onChange={e=>{set(e.target.value);pick('all');more(8)}}>{Object.entries(types).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <select aria-label={L('장면 연도','Scene year','シーン年')} value={year} onChange={e=>{choose(e.target.value);more(8)}}><option value="">{L('모든 연도','All years','全年')}</option>{[...new Set([...years,...(year?[year]:[])])].map(x=><option key={x}>{x}</option>)}</select>
 {!!eras.length&&<select aria-label={L('활동기','Era','活動期')} value={era} onChange={e=>period(e.target.value)}><option value="all">{L('모든 활동기','All eras','全活動期')}</option>{eras.map(x=><option key={x}>{x}</option>)}</select>}
 {filter==='sub'&&<select aria-label={L('자막 언어','Subtitle language','字幕言語')} value={lang} onChange={e=>pick(e.target.value)}>{languages().map(([id,label])=><option key={id} value={id}>{id==='all'?L('모든 언어','All languages','全言語'):label}</option>)}</select>}
 <label><input type="checkbox" checked={unseen} onChange={e=>limit(e.target.checked)}/>{L('미시청만','Unwatched only','未視聴のみ')}</label>
 </div>
 <p className="sceneCounts" role="status">{L('영상','Videos','動画')} {num(rows.length)}　·　{L('구간','Segments','区間')} {ready?num(total):'—'}　{notice}</p>
 {(failed||issue)&&<p role="alert">{L('일부 구간을 읽거나 저장하지 못했어요.','Some moments could not be loaded or saved.','一部の区間を読み込み・保存できませんでした。')}</p>}
 {ready&&!!rows.length&&!total&&<p className="recHint">{L('아직 등록된 구간이 없어요. 아래 영상에서 직접 장면을 남길 수 있어요.','No segments indexed yet. Play a video below to mark a moment.','登録された区間はありません。下の映像から記録できます。')}</p>}
 {!rows.length&&<p>{L('조건에 맞는 기록이 없어요.','No matching records.','該当する記録がありません。')}</p>}
 {rows.slice(0,take).map(({video,hits})=><article key={video.id} className="sceneRow">
 <button className="recClip" onClick={()=>play({video})}><VideoThumbnail id={video.id}/><span><Faces members={foreground(video.members,[left,right])}/><small>{video.date||'—'} · {video.channel}</small><strong>{recordText(video.title)}</strong>
 <small>{L('재생 · 장면 기록','Play & mark','再生・記録')} ▶</small></span></button>
 {!!hits.length&&<Matches key={[q,year,filter,lang].join('/')} hits={hits} render={c=><div className="momentLine" key={c.id}>
 <button onClick={()=>play({video,sec:c.sec})}><b>{timeLabel(c.sec)}</b>　{confirmed(c)?types.both:types[c.kind]}　{c.text}</button>
 <button aria-pressed={saved.has(idFor(c))} onClick={()=>save(saved.has(idFor(c))?marks.filter(x=>idFor(x)!==idFor(c)):[c,...marks].slice(0,300))}>{types.saved} {saved.has(idFor(c))?'✓':'＋'}</button>
 {c.kind==='chapter'&&<><a className="recSource" href={'https://www.youtube.com/watch?v='+video.id+'&t='+c.sec+'s'} target="_blank" rel="noreferrer">{L('설명란','Description','概要欄')}{c.checkedAt?' · '+kstTimestamp(c.checkedAt):''} ↗</a><CopyLink url={timeHref(video.id,c.sec)}/></>}
 {c.kind==='note'&&<button onClick={async()=>{try{await cueStore(c.id);save(marks.filter(x=>x.id!==c.id));say('')}catch{say(storageWarning())}}}>{L('삭제','Delete','削除')}</button>}
 </div>}/>}
 </article>)}
 {rows.length>take&&<button className="recButton" onClick={()=>more(take+8)}>{L('영상 더 보기','Show more','もっと見る')}</button>}
 {active&&<VideoModal video={active.video} autoPlay startAt={active.sec} onClose={()=>play(undefined)}><Mark item={active} pair={[left,right]} done={()=>{play(undefined);set('all');search('');pick('all');limit(false);say(L('장면을 저장했어요','Moment saved','保存しました'))}}/></VideoModal>}
 </section>
}
function Matches({hits,render}:{hits:Cue[];render:(c:Cue)=>React.ReactNode}){
 const [count,show]=useState(3)
 return <>{hits.slice(0,count).map(render)}{count<hits.length&&<button className="recButton" onClick={()=>show(count+12)}>{L('구간 더 보기','More segments','区間を表示')} · {count}/{hits.length}</button>}</>
}
