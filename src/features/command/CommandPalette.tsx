import { ArrowDown, ArrowRight, ArrowUp, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { href } from '../../app/routes'
import { Modal, Tabs } from '../../components/ui'
import { asset } from '../../data/DataSyncService'
import { t } from '../../i18n/locale'
import { memberNames, recordText } from '../../i18n/records'
import type { Reason, SearchKind, SearchMatch } from './rank'

let worker: Worker|undefined
let sequence=0
const kind: Record<SearchKind,string>={member:'멤버',dimension:'디멘션',photo:'사진',objekt:'Objekt',video:'영상',release:'음반',activity:'활동',gravity:'Gravity',episode:'배지전쟁'}
const badges: Record<Reason,string>={title:'제목 일치',member:'멤버 일치',year:'연도 일치',ballad:'발라드 디멘션',live:'무대 관련',badge:'배지전쟁 관련',full:'완전체 활동',first:'초기 활동',catalogue:'자료 설명 일치'}
const examples=['발라드 유닛 무대','배지전쟁 활약 에피소드','2024년 완전체 첫 활동']
function route(row:SearchMatch) {
  switch(row.type) {
    case 'member': return href('members',row.id)
    case 'dimension': return href('archive','dimensions',{dimension:row.id})
    case 'release': return href('archive','discography',{release:row.id})
    case 'activity': return href('archive','schedule',{date:row.date ?? '',event:row.id})
    case 'gravity': return href('archive','gravity',undefined,row.id)
    case 'episode': return href('media','badge-war',{season:row.season ?? '',episode:row.id})
    case 'video': return href('media','all',{video:row.id})
    default: return href('archive','search',{record:row.id,type:row.type})
  }
}
type Response = {id:number; partial?:boolean; results?:SearchMatch[]; failed?:boolean}

export default function CommandPalette({ close }: {close:()=>void}) {
  const [input,setInput]=useState('')
  const [mode,setMode]=useState<'semantic'|'keyword'>('semantic')
  const [batch,setBatch]=useState<{key:string;state:'ready'|'failed';partial?:boolean;rows:SearchMatch[]}>()
  const [selected,setSelected]=useState(0)
  const field=useRef<HTMLInputElement>(null)
  const list=useId()
  const key=`${mode}:${input.trim()}`
  const ready=input.trim() && batch?.key===key ? batch : undefined
  const rows=ready?.rows ?? []
  useEffect(()=>{field.current?.focus()},[])
  useEffect(()=>{
    const query=input.trim()
    if (!query) return
    let remove:(()=>void)|undefined
    const timer=window.setTimeout(()=>{
      try {
        const task=worker ??= new Worker(new URL('./search.worker.ts',import.meta.url),{type:'module'})
        const id=++sequence
        const onMessage=(event:MessageEvent<Response>)=>{
          if(event.data.id!==id) return
          setBatch({key,state:event.data.failed?'failed':'ready',partial:event.data.partial,rows:event.data.results ?? []})
        }
        const onError=()=>{
          task.terminate()
          if(worker===task) worker=undefined
          setBatch({key,state:'failed',rows:[]})
        }
        task.addEventListener('message',onMessage)
        task.addEventListener('error',onError,{once:true})
        remove=()=>{task.removeEventListener('message',onMessage);task.removeEventListener('error',onError)}
        task.postMessage({id,base:asset('./'),query,semantic:mode==='semantic'})
      } catch { setBatch({key,state:'failed',rows:[]}) }
    },70)
    return ()=>{window.clearTimeout(timer);remove?.()}
  },[input,key,mode])
  const update=(value:string)=>{setInput(value);setSelected(0)}
  const choose=(hash:string)=>{if(window.location.hash!==hash)window.location.hash=hash;close()}
  const openLegacy=()=>choose(href('archive','search',input.trim()?{q:input.trim()}:undefined))

  return <Modal label={t('통합 검색')} className="command-modal" onClose={close}>
    <Tabs label={t('검색 모드')} value={mode} choices={[[ 'semantic',t('자연어 큐레이터') ],[ 'keyword',t('키워드 검색') ]]} onChange={value=>{setSelected(0);setMode(value);field.current?.focus()}}/>
    <form onSubmit={event=>{event.preventDefault(); const row=rows[selected]; if(row)choose(route(row));else if(ready)openLegacy()}}>
      <label className="command-field"><Search size={19} aria-hidden/><input role="combobox" aria-label={t('아카이브 검색어')} aria-expanded={rows.length>0} aria-controls={list}
        aria-activedescendant={rows[selected]?`${list}-${selected}`:undefined} aria-autocomplete="list" ref={field}
        value={input} onChange={event=>update(event.target.value)} maxLength={160}
        placeholder={mode==='semantic'?t('찾는 활동이나 장면을 문장으로 입력'):t('멤버, 제목, S넘버')}
        onKeyDown={event=>{
          if(!rows.length || (event.key!=='ArrowDown'&&event.key!=='ArrowUp')) return
          event.preventDefault()
          const next=(selected+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length
          setSelected(next)
          document.getElementById(`${list}-${next}`)?.scrollIntoView({block:'nearest',behavior:'instant'})
        }}/></label>
    </form>
    {!input.trim() && mode==='semantic' && <div className="command-examples" aria-label={t('검색 예시')}>
      {examples.map(example=><button key={example} type="button" className="small-link" onClick={()=>{update(t(example));field.current?.focus()}}>{t(example)}<ArrowRight size={13} aria-hidden/></button>)}
    </div>}
    <p className="command-status" role="status">{input.trim() ? !ready ? t('검색 결과를 불러오는 중') : ready.state==='failed' ? t('검색 인덱스를 열 수 없어요') :
      rows.length ? t('{0}개 추천 기록',rows.length) : t('조건에 맞는 추천 기록이 없어요') : t('사진, Objekt, 영상, 일정과 투표 기록을 함께 검색')}</p>
    {ready?.partial && <p className="feed-note">{t('연결 가능한 기본 자료로 검색 중')}</p>}
    <ul className="command-results" id={list} role="listbox" aria-label={t('추천 기록')}>
      {rows.map((row,index)=><li key={`${row.type}:${row.id}`} id={`${list}-${index}`} role="option" aria-selected={index===selected}>
        <button type="button" tabIndex={-1} onPointerMove={()=>setSelected(index)} onClick={()=>choose(route(row))}>
          <span className="command-kind">{t(kind[row.type])}{row.date && ` · ${row.date.slice(0,10)}`}</span>
          <strong>{row.type==='member'?memberNames(row.members):recordText(row.title)}</strong>
          {row.reasons.length>0 && <span className="command-reasons">{row.reasons.map(reason=><span key={reason}>{t(badges[reason])}</span>)}</span>}
          <ArrowRight aria-hidden size={15} className="command-go"/>
        </button>
      </li>)}
    </ul>
    <div className="command-footer"><span><ArrowUp size={13} aria-hidden/><ArrowDown size={13} aria-hidden/> {t('결과 선택')}</span><button type="button" className="text-link" onClick={openLegacy}>{t('전체 검색 열기')} <ArrowRight size={15} aria-hidden/></button></div>
  </Modal>
}
