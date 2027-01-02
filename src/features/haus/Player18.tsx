import { StepLabel205 } from '../StepLabel205'
import {useEffect,useRef,useState} from 'react'
import {L} from '../os/common'
import {wording} from '../../i18n/wording.js'
import {recordMap,records,recordCover} from './collection'
import {key18,studio18,title18,type Pick18,type Player18} from './disc18'
import {clock17} from '../desktop/model17'
import type {Tune} from './Room'
import {useFeed} from '../../data/DataSyncService'
import {recordText} from '../../i18n/records'
import {normalize} from '../os/common'

export type Turntable={player:Player18; pick:Pick18; choose:(p:Pick18)=>void;open:(id:string)=>void; play:(v:Tune)=>void}
function Transport({player:p}:{player:Player18}){
 const [time,read]=useState(0),[length,limit]=useState(0)
 const [volume,level]=useState(p.props.ref.current?.volume??1)
 useEffect(()=>{
  const a=p.props.ref.current!
  const sync=()=>{read(a.currentTime||0);limit(Number.isFinite(a.duration)?a.duration:0)}
  sync()
  a.addEventListener('timeupdate',sync);a.addEventListener('durationchange',sync)
  return ()=>{a.removeEventListener('timeupdate',sync);a.removeEventListener('durationchange',sync)}
 },[p.song])
 const song=p.song
 if(!song)return null
 const count=p.linked.filter(k=>k.startsWith(song.album+'/')).length
 return <section className="transport18">
  <div><small>{p.playing?'ON AIR':'PAUSED'}</small><strong>{wording(title18(song))}</strong><button onClick={p.stop}>{L('종료','Stop','停止')}</button></div>
  <div><span>{clock17(time)}</span><input aria-label={L('재생 위치','Seek','再生位置')} type="range" min={0} max={length||1} disabled={!length} step=".1" value={Math.min(time,length)} onChange={e=>{const n=Number(e.target.value);p.props.ref.current!.currentTime=n;read(n)}}/><span>{clock17(length)}</span></div>
  <div className="playerControls18">
   <button disabled={count<2} aria-label={L('이전 곡','Previous track','前の曲')} onClick={()=>p.skip(-1)}><StepLabel205 action="prev"/></button>
   <button className="hot" onClick={()=>void p.start(song)}>{p.playing?L('일시정지','Pause','一時停止'):L('재생','Play','再生')}</button>
   <button disabled={count<2} aria-label={L('다음 곡','Next track','次の曲')} onClick={()=>p.skip(1)}><StepLabel205 action="next"/></button>
   <button aria-pressed={p.loop} onClick={()=>p.repeat(!p.loop)}>{L('한 곡 반복','Repeat','リピート')}</button>
   <label>♫ <input aria-label={L('음량','Volume','音量')} type="range" min={0} max={1} step=".02" value={volume} onChange={e=>{const a=p.props.ref.current!;a.volume=Number(e.target.value);level(a.volume)}}/></label>
  </div>
 </section>
}
function Videos({pick,play}:{pick:Pick18;play:Turntable['play']}){
 const songs=useFeed('videos').value.items
 const track=recordMap.get(pick.album)!.tracks[pick.index]
 const related=songs.filter(v=>!v.unavailable&&v.id!==track.video&&v.broadcast?.song&&normalize(v.broadcast.song)===normalize(track.title))
 const [more,increase]=useState(6)
 const main=track.video&&!songs.some(v=>v.id===track.video&&v.unavailable)
 return <div className="movie18">
 {main&&<button className="hot" onClick={()=>play({ch:1,video:track.video})}>{wording(track.title)}　/　HAUS TV</button>}
 {related.slice(0,more).map(v=><button key={v.id} onClick={()=>play({ch:1,video:v.id})}>{v.date}　{recordText(v.title)}</button>)}
 {related.length>more&&<button onClick={()=>increase(more+12)}>{L('더 보기','More','もっと見る')}</button>}
 {!main&&!related.length&&<p>{L('연결된 영상이 없어요','No linked videos','関連動画はありません')}</p>}
 <a href={'#/home/replay?q='+encodeURIComponent(track.title)}>STAGE REPLAY</a>
 </div>
}
export default function Player18({player:p,pick,choose,open,play}:Turntable){
 const [video,watch]=useState(false),[confirm,ask]=useState('')
 const album=recordMap.get(pick.album)!,track=album.tracks[pick.index],id=key18(pick)
 const linked=p.linked.includes(id)
 const active=p.song&&key18(p.song)===id
 const file=useRef<HTMLInputElement>(null)
 const pickFile=()=>file.current?.click()
 const chooseTrack=(next:Pick18)=>{ask('');p.tell('');choose(next)}
 const turn=(step:number)=>{
  const next=records[(records.indexOf(album)+step+records.length)%records.length]
  chooseTrack({album:next.id,index:0})
 }
 const advance=()=>{if(pick.index+1>=album.tracks.length)turn(1);else chooseTrack({...pick,index:pick.index+1})}
 const listen=()=>{if(linked)void p.start(pick);else pickFile()}
 return <section className="deck176 vinyl18" data-playing={!!p.playing&&!!active}>
 <div className="vinylHero18">
  <div className="wood176">
   <button type="button" className="disc176" aria-label={L('다음 수록곡','Next track info','次の曲の情報')} onClick={advance}>
    <img src={recordCover(album.id)} alt=""/>
   </button>
   <div className="tone176" aria-hidden><i style={{transform:'rotate('+(18+15*pick.index/Math.max(1,album.tracks.length-1))+'deg)'}}/></div>
   <div className="sleeve176"><img src={recordCover(album.id)} alt=""/></div>
  </div>
  <div className="deckMeta176" aria-live="polite">
   <small>{album.date} <span>{String(pick.index+1).padStart(2,'0')} / {String(album.tracks.length).padStart(2,'0')}</span></small>
   <strong>{wording(track.title)}</strong><span>{track.title!==album.title&&wording(album.title)} <em>{wording(album.artist)}</em></span>
  </div>
 </div>
 <div className="hsRow pick183">
  <button aria-label={L('이전 음반','Previous album','前の作品')} onClick={()=>turn(-1)}>{L('이전','Prev','前へ')}</button>
  <select aria-label={L('턴테이블 음반','Turntable album','レコード')} value={album.id} onChange={e=>chooseTrack({album:e.target.value,index:0})}>
   {records.map(v=><option key={v.id} value={v.id}>{wording(v.title)}</option>)}
  </select>
  <button aria-label={L('다음 음반','Next album','次の作品')} onClick={()=>turn(1)}>{L('다음','Next','次へ')}</button>
 </div>
 <div className="modes18">
  <button aria-pressed={!video} onClick={()=>watch(false)}>{L('노래만 듣기','Audio only','曲を聴く')}</button>
  <button aria-pressed={video} onClick={()=>{p.pause();watch(true)}}>{L('영상 보기','Watch video','映像を見る')}</button>
 </div>
 {video?<Videos key={id} pick={pick} play={play}/>:<>
 {p.song&&<Transport player={p}/>}
 <input hidden ref={file} type="file" accept="audio/*,.flac,.m4a,.mp3,.wav,.ogg,.opus" aria-label={L('곡 파일 선택','Choose audio','音源ファイル')} onChange={e=>{void p.connect(pick,Array.from(e.target.files||[]));e.target.value=''}}/>
 <div className="attach18">
 {(!linked||!active)&&<button className="hot" disabled={p.busy} onClick={listen}>{linked?L('재생','Play','再生')+'　'+wording(track.title):L('내 음원으로 듣기','Choose file & play','音源を選んで再生')}</button>}
 {linked&&<><button disabled={p.busy} onClick={pickFile}>{L('파일 교체','Replace','音源を変更')}</button>
 <button disabled={p.busy} onClick={()=>{if(confirm===id){void p.remove(pick);ask('')}else ask(id)}}>{confirm===id?L('저장한 사본 삭제','Delete saved copy','保存した音源を削除'):L('연결 해제','Unlink','解除')}</button></>}
 <label className="multi18">{L('앨범 일괄 연결','Match album','一括登録')}<input type="file" multiple accept="audio/*" disabled={p.busy} onChange={e=>{void p.connect(pick,Array.from(e.target.files||[]),true);e.target.value=''}}/></label>
 </div>
 {p.notice&&<p role="status">{p.notice}</p>}
 {p.stale&&<p role="alert">{L('음원을 저장할 수 없어 이 창을 닫기 전까지만 들을 수 있어요','New audio is available only for this visit','音源は今回のみ再生できます')}</p>}
 <small>{L('음원은 이 브라우저에만 저장돼요','Audio stays in this browser','音源はこのブラウザにのみ保存されます')}</small><small>{L('여러 곡을 고르면 파일 이름과 곡명이 같은 자리에만 넣고 앨범 순서대로 재생해요','Match file names to empty tracks for playback in album order','ファイル名が曲名と一致する空き枠に登録し、曲順に再生')}</small>
 <div className="attach18"><button onClick={()=>void p.start(studio18)}>{p.playing&&p.song?.album===studio18.album?'Ⅱ':'▶'}　Room 24  {L('기본 연주곡','House instrumental','内蔵曲')}</button>
 <a href={'https://music.youtube.com/search?q='+encodeURIComponent('tripleS '+track.title)} target="_blank" rel="noreferrer">YouTube Music</a></div>
 </>}
 <ol className="tracks18">{album.tracks.map((t,index)=>{
 const target={album:album.id,index},has=p.linked.includes(key18(target))
 return <li key={index}><button aria-pressed={index===pick.index} onClick={()=>chooseTrack(target)}>
 <span>{String(index+1).padStart(2,'0')}</span><strong>{wording(t.title)}</strong><small>{has&&<span>{L('음원','Audio','音源')}</span>}{t.video&&<span>{L('영상','Video','映像')}</span>}</small></button></li>
 })}</ol>
 <div className="hsRow"><button onClick={()=>open('album-'+album.id)}>{L('수록곡과 영상 보기','Tracks and videos','収録曲と映像')}</button>
 <button onClick={advance}>{L('다음 곡 정보','Next track info','次の曲の情報')}</button></div>
 </section>
}
