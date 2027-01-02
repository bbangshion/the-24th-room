import {filmArtwork} from '../../data/albumArtwork'
import {useEffect,useRef,useState} from 'react'
import {Bookmark,Search} from 'lucide-react'
import {useWav,toggleItem} from '../../app/wavState'
import {VideoModal,inHistory} from '../../components/Cards'
import {asset} from '../../data/DataSyncService'
import {archiveMVIds} from '../../data/pulseSources'
import {releases,thumbOf} from '../../data/catalog'
import type {Film196} from '../../data/musicIndex196'
import {useLocale} from '../../i18n/locale'
import {L} from '../os/common'
import {lastMoment} from '../records/resume'
import {MVCompanion} from './MVCompanion'
import {duplicateIds204,edition204} from './edition204'
import {EditionWarning204,useEditionCheck204} from './EditionWarning204'
import './music196.css'

export const keyOf=(s:string)=>s.normalize('NFKC').toLocaleLowerCase().replace(/[\s’'\-()]/g,'')
const two=(n:number)=>String(n).padStart(2,'0')
const stamp=(n:number)=>two(Math.floor(n/60))+':'+two(n%60)
export const cover=(film:Film196)=>asset(filmArtwork(film))
export const headline=(film:Film196)=>film.title.replace(/-Japanese Ver\.-$/,'Japanese Version')
export function loadList(raw:unknown){
  if(!Array.isArray(raw))throw Error('Invalid film index')
  const rows=new Map<string,Film196>()
  for(const r of raw){
    if(r&&archiveMVIds.includes(r.id)&&!rows.has(r.id)&&r.official===true&&!r.unavailable&&
      typeof r.title==='string'&&typeof r.artist==='string'&&typeof r.date==='string'&&
      typeof r.album==='string'&&/^[a-z0-9-]*$/.test(r.album)&&Array.isArray(r.members))rows.set(r.id,r)
  }
  return [...rows.values()]
}
export function Poster({film}:{film:Film196}){
  const [fallback,useCover]=useState(false)
  const saveData=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  if(fallback)return <span className="mv196-sleeve">
    <img src={cover(film)} alt="" className="mv196-haze"/>
    <img src={cover(film)} alt="" className="mv196-cover"/>
  </span>
  return <img className="mv196-poster" alt="" src={thumbOf(film.id,saveData?'mqdefault':'maxresdefault')}
    onError={()=>useCover(true)} onLoad={e=>{if(e.currentTarget.naturalWidth<256)useCover(true)}}/>
}
export default function MusicVideos({initial}:{initial:string|null}){
  const wav=useWav(),locale=useLocale()
  const screen=useRef<HTMLDivElement>(null)
  const [list,setList]=useState<Film196[]>()
  const [blocked,setBlocked]=useState<Set<string>>(()=>new Set())
  const [error,fail]=useState(false),[attempt,retry]=useState(0)
  const [term,search]=useState(''),[savedOnly,filter]=useState(false)
  const [selection,select]=useState<{id:string;at:number}|null>(null)
  const [previous,remember]=useState(lastMoment)
  const [lastPick,pick]=useState(initial)
  useEffect(()=>{
    const sync=()=>remember(lastMoment())
    window.addEventListener('wav:resume',sync)
    return ()=>window.removeEventListener('wav:resume',sync)
  },[])
  useEffect(()=>{
    const ctrl=new AbortController()
    fail(false)
    fetch(asset('data/music-videos.json'),{signal:ctrl.signal}).then(r=>{
      if(!r.ok)throw Error('Missing film index')
      return r.json()
    }).then(data=>{if(!ctrl.signal.aborted){setBlocked(duplicateIds204(data));setList(loadList(data))}})
      .catch(()=>{if(!ctrl.signal.aborted)fail(true)})
    return ()=>ctrl.abort()
  },[attempt])
  const film=list?.find(x=>x.id===selection?.id)??list?.find(x=>x.id===lastPick)??
    list?.find(x=>x.id===previous?.id&&previous.sec>=5)??list?.find(x=>x.album==='baby-flower')??list?.[0]
  const {checking,issue}=useEditionCheck204(film,film&&blocked.has(film.id)?'catalogue':film&&edition204(film,releases).issue)
  if(error)return <div className="mv196-empty" role="alert">
    {L('목록을 불러오지 못했어요','Could not load the list','リストを読み込めませんでした')}
    <button onClick={()=>retry(x=>x+1)}>{L('다시 시도','Retry','再試行')}</button></div>
  if(!list)return <progress aria-label={L('로딩 중','Loading','読み込み中')}/>
  if(!film)return <p>{L('등록된 뮤직비디오가 없어요','No music videos available','動画がありません')}</p>
  const active=selection?.id===film.id
  const saved=inHistory(film,wav.saved)
  const mark=previous?.id===film.id&&previous.sec>=5?previous.sec:0
  const q=keyOf(term)
  const items=list.filter(f=>(!savedOnly||inHistory(f,wav.saved))&&
    keyOf([headline(f),f.artist,f.date,f.album].join(' ')).includes(q))
  const play=(id:string,at=0)=>{
    pick(id)
    select({id,at})
    const el=screen.current
    if(el&&el.getBoundingClientRect().top<64)el.scrollIntoView({block:'start'})
  }
  const stop=()=>{select(null);remember(lastMoment())}
  const date=new Intl.DateTimeFormat(locale==='ko'?'ko-KR':locale==='ja'?'ja-JP':'en-GB',
    {month:'long',year:'numeric',day:'numeric',timeZone:'UTC'}).format(new Date(film.date+'T00:00:00Z'))
  return <section className="mv196" aria-label={L('뮤직비디오','Music videos','ミュージックビデオ')}>
    <div className="mv196-focus">
      <div className="mv196-screen" ref={screen}>
        {active?<VideoModal key={film.id} inline video={film} startAt={selection.at} autoPlay onClose={stop}/>:
          <button className="mv196-open" onClick={()=>play(film.id)} aria-label={headline(film)+' '+L('재생','Play','再生')}>
            {!checking&&!issue&&<Poster key={film.id} film={film}/>}
            <strong>{L('재생','Play','再生')}</strong>
          </button>}
      </div>
      {issue&&<EditionWarning204 issue={issue}/>}
      {active&&!issue&&!checking&&<MVCompanion id={film.id} player={screen} share/>}
      <div className="mv196-info">
        <div>
          <div className="mv196-meta"><span>{film.artist}</span><time dateTime={film.date}>{date}</time></div>
          <h2>{headline(film)}</h2>
        </div>
        <button className="mv196-save" aria-pressed={saved} onClick={()=>toggleItem('saved',film.id,film.alternateIds)}>
          <Bookmark aria-hidden size={18} fill={saved?'currentColor':'none'}/>{saved?L('보관됨','Saved','保存済み'):L('보관','Save','保存')}
        </button>
      </div>
      {active?<button className="mv196-secondary" onClick={stop}>{L('재생 닫기','Close player','再生を閉じる')}</button>:
        mark>0&&<button className="mv196-secondary" onClick={()=>play(film.id,mark)}>{L('이어보기','Resume','続きから')}　{stamp(mark)}</button>}
    </div>
    <div className="mv196-index">
      <div className="mv196-bar">
        <button onClick={()=>filter(false)} aria-pressed={!savedOnly}>{L('전체','All','すべて')} <span>{list.length}</span></button>
        <button onClick={()=>filter(true)} aria-pressed={savedOnly}>{L('보관함','Saved','保存済み')}</button>
        <label><Search size={16} aria-hidden/><input type="search" value={term} onChange={e=>search(e.target.value)}
          aria-label={L('곡명 검색','Search songs','曲名検索')} placeholder={L('곡명 검색','Search','曲名検索')}/></label>
      </div>
      <div className="mv196-rows">
        {items.map(f=><button type="button" key={f.id} data-mv={f.id} aria-current={f.id===film.id?'true':undefined}
          onClick={()=>play(f.id)}>
          {(f===film?issue:blocked.has(f.id)||edition204(f,releases).issue)?<span className="edition204-missing" aria-hidden/>:
            <img src={cover(f)} loading="lazy" alt="" width="52" height="52"/>}
          <span><strong>{headline(f)}</strong><small>{f.artist}</small></span>
          {active&&f.id===film.id?<em>{L('선택됨','Selected','選択中')}</em>:<time dateTime={f.date}>{f.date.slice(0,4)}</time>}
        </button>)}
        {!items.length&&<div className="mv196-empty" role="status">{q?L('일치하는 곡이 없어요','No matches','一致する曲はありません'):
          L('보관한 뮤직비디오가 없어요','No saved videos','保存した動画はありません')}
          <button onClick={()=>{search('');filter(false)}}>{L('전체 보기','Show all','すべて表示')}</button>
        </div>}
      </div>
    </div>
  </section>
}
