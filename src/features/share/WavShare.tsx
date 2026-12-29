import './captions'
import { Copy,Download,Link,Upload } from 'lucide-react'
import { useMemo,useState } from 'react'
import { cabinet } from '../../../museum/src/museum/store.js'
import { saveFile } from '../../app/export'
import { href } from '../../app/routes'
import { useWav } from '../../app/wavState'
import { asset } from '../../data/DataSyncService'
import { Empty,SectionTitle,Select,TextLink } from '../../components/ui'
import { getLocale,t,uiCopy } from '../../i18n/locale'
import { maxSharedFileBytes,validateExhibit,validateSharedWav } from './shareModel'
import type { SharedExhibit,SharedWav } from './shareModel'
import { ShareGallery } from './ShareGallery'
import { useShareableState } from './useShareableState'
import './share.css'

function exhibits(): {id:string;show:SharedExhibit}[] {
  try {
    return cabinet(window.localStorage).read().shows.map((entry:{id:string;show:unknown})=>({id:entry.id,show:validateExhibit(entry.show)}))
  } catch { return [] }
}
type SharingKey='owned'|'wish'|'since'
const toggles: Record<SharingKey,string>={owned:'소장 목록',wish:'위시리스트',since:'입덕일'}

export default function WavShare({ token, exhibitionId }: {token?:string|null;exhibitionId?:string|null}) {
  const local=useWav()
  const [shows]=useState(exhibits)
  const [exhibition,setExhibition]=useState(()=>shows.some(item=>item.id===exhibitionId)?exhibitionId!:'none')
  const [fields,setFields]=useState<Record<SharingKey,boolean>>({owned:!exhibitionId,wish:!exhibitionId,since:false})
  const [notice,setNotice]=useState('')
  const [file,setFile]=useState<SharedWav|null>(null)
  const {view,creation,create,clear}=useShareableState(token)
  const state = useMemo<SharedWav>(()=>({
    version:1,
    owned:fields.owned?Object.keys(local.owned):[],
    wish:fields.wish?Object.keys(local.wish):[],
    since:fields.since&&local.since?local.since:undefined,
    exhibition:shows.find(item=>item.id===exhibition)?.show,
  }),[exhibition,fields,local.owned,local.since,local.wish,shows])
  const hasContent=Boolean(state.owned.length||state.wish.length||state.since||state.exhibition)
  const imported=view.status==='ready'?view.state:file

  function download() {
    setNotice('')
    try {
      const data=validateSharedWav(state)
      saveFile('THE-24TH-PLATFORM-share.24wav.json',new Blob([JSON.stringify(data)],{type:'application/json'}))
      setNotice('읽기 전용 공유 파일을 만들었어요')
    } catch { setNotice('공유 파일을 만들 수 없어요') }
  }
  async function copy() {
    if (creation.status!=='ready') return
    try {
      await navigator.clipboard.writeText(creation.url)
      setNotice('공유 링크를 복사했어요')
    } catch { setNotice('아래 주소를 길게 눌러 복사해 주세요') }
  }
  async function read(file: File) {
    setNotice('')
    try {
      if (file.size>maxSharedFileBytes) throw new Error('Too large')
      setFile(validateSharedWav(JSON.parse(await file.text())))
    } catch { setNotice('올바른 읽기 전용 공유 파일을 선택해 주세요') }
  }
  function edited() { clear();setNotice('') }
  const filePicker=<label className="button outline upload-input"><Upload size={16} aria-hidden/>{t('공유 파일 열기')}<input type="file" aria-label={t('공유 파일 열기')} accept=".json,application/json" onChange={event=>{
    const chosen=event.currentTarget.files?.[0]
    event.currentTarget.value=''
    if (chosen) void read(chosen)
  }}/></label>

  if (token || file) {
    return <div className="feature-body">
      {view.status==='loading' && <p role="status">{t('공유 기록을 여는 중')}</p>}
      {view.status==='invalid' && !imported && <Empty action={filePicker}>{t('열 수 없는 공유 링크예요')}</Empty>}
      {imported && <ShareGallery key={token ?? JSON.stringify(imported.exhibition ?? {})} shared={imported}/>}
      {notice && <p role="status">{t(notice)}</p>}
      <div className="inline-actions"><TextLink href={href('my','share')}>{t('내 공유 기록 만들기')}</TextLink>
        {file && <button type="button" className="button outline" onClick={()=>setFile(null)}>{t('공유 파일 닫기')}</button>}</div>
    </div>
  }
  return <section className="share-composer">
    <SectionTitle tag="PORTABLE EXHIBITION" title={t('내 전시와 컬렉션 공유')}><TextLink href={href('my','trade')}>{t('Objekt 교환표')}</TextLink></SectionTitle>
    <p className="feed-note">{t('공유 링크를 받은 사람은 선택한 기록의 사본을 볼 수 있어요')}</p>
    <div className="share-options">
      <fieldset><legend>{t('공유할 기록')}</legend>{Object.entries(toggles).map(([key,label])=>{
        const field=key as SharingKey
        return <label key={field}><input type="checkbox" checked={fields[field]} onChange={event=>{setFields({...fields,[field]:event.target.checked});edited()}}/>{t(label)}</label>
      })}</fieldset>
      <Select label={t('공유할 전시관')} value={exhibition} choices={[['none',t('선택 없음')],...shows.map(item=>[item.id,uiCopy(item.show.title)||t('이름 없는 전시')] as const)]} onChange={id=>{setExhibition(id);edited()}}/>
      <TextLink href={`${asset('museum/index.html')}?lang=${getLocale()}#/personal`}>{t('나만의 전시 편집')}</TextLink>
    </div>
    <dl className="share-counts"><div><dt>{t('소장 목록')}</dt><dd>{state.owned.length}</dd></div><div><dt>{t('위시리스트')}</dt><dd>{state.wish.length}</dd></div></dl>
    <div className="inline-actions">
      <button type="button" className="button primary" disabled={!hasContent||creation.status==='working'} onClick={()=>{setNotice('');void create(state)}}><Link size={16} aria-hidden/>{t(creation.status==='working'?'공유 링크를 만드는 중':'공유 링크 만들기')}</button>
      <button type="button" className="button outline" disabled={!hasContent} onClick={download}><Download size={16} aria-hidden/>{t('공유 파일 저장')}</button>{filePicker}
    </div>
    {creation.status==='ready' && <div className="share-link"><label className="field"><span>{t('읽기 전용 링크')}</span><input type="url" readOnly value={creation.url} onFocus={event=>event.currentTarget.select()}/></label>
      <button type="button" className="button outline" onClick={()=>void copy()}><Copy size={16} aria-hidden/>{t('링크 복사')}</button><TextLink href={creation.url}>{t('공유 미리보기')}</TextLink></div>}
    {creation.status==='file' && <p className="feed-note" role="status">{t('이 컬렉션은 공유 파일로 열 수 있어요')}</p>}
    {creation.status==='error' && <p className="feed-note" role="status">{t('공유 링크를 만들 수 없어요')}</p>}
    {notice && <p className="feed-note" role="status">{t(notice)}</p>}
  </section>
}
