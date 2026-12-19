import { currentPortrait } from '../../data/currentPortrait'
import { Download, Film } from 'lucide-react'
import { useEffect,useMemo,useRef,useState } from 'react'
import { dateText,kstDay,useToday } from '../../app/dates'
import { saveFile } from '../../app/export'
import { href } from '../../app/routes'
import { useWav } from '../../app/wavState'
import { LazyImage, SectionTitle, TextLink, External } from '../../components/ui'
import { useBadgeFeed,useGravityFeed } from '../../data/CompetitionFeeds'
import { asset,useFeed } from '../../data/DataSyncService'
import { dimensions,memberIndex,members } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { t,uiCopy,useLocale } from '../../i18n/locale'
import { memberName,recordText } from '../../i18n/records'
import { unitChannels } from './model'
import type { UnitAnalysis,UnitChannel } from './model'
import { useUnitAnalysis } from './useUnitAnalysis'
import './dimension.css'

const metrics:Record<UnitChannel,string>={dimension:'공동 디멘션',signal:'공동 SIGNAL',activity:'공동 활동·배지전쟁',gravity:'Gravity 후보 기록'}
const concepts:Record<UnitAnalysis['concept'],string>={
  dimension:'유닛 연대기',signal:'SIGNAL 다이어리',activity:'퍼포먼스 앙상블',gravity:'WAV 셀렉션',open:'첫 장면',
}
const portraitPath=(id:MemberId)=>currentPortrait(id).image
function sourceDay(value:string){
  if(!value.includes('T'))return value
  const date=new Date(value)
  return Number.isFinite(date.valueOf())?kstDay(date):''
}
function EvidenceLink({item}:{item:UnitAnalysis['evidence'][number]}){
  const label=recordText(item.title)
  if(item.kind==='dimension')return <TextLink href={href('archive','dimensions',{dimension:item.id})}>{label}</TextLink>
  if(item.kind==='signal')return <TextLink href={href('media','signal',{video:item.id})}>{label}</TextLink>
  if(item.season)return <TextLink href={href('media','badge-war',{season:item.season,episode:item.id})}>{label}</TextLink>
  return <External href={item.source}>{label}</External>
}

export default function DimensionStudio(){
  const locale=useLocale(),today=useToday()
  const {favorites,theme}=useWav()
  const [ids,setIds]=useState<MemberId[]>(()=>favorites.length>=2?favorites.slice(0,8):['S01','S24'])
  const [name,setName]=useState('')
  const [busy,setBusy]=useState<'png'|'motion'>()
  const [status,setStatus]=useState('')
  const operation=useRef<AbortController|null>(null)
  useEffect(()=>()=>operation.current?.abort(),[])
  const {value:video,status:videoStatus}=useFeed('videos')
  const {value:latest,status:latestStatus}=useFeed('latest')
  const badge=useBadgeFeed(),gravity=useGravityFeed()
  const input=useMemo(()=>({
    dimensions,
    signals:video.items.filter(record=>record.kind==='signal'&&record.official),
    activities:latest.events,seasons:badge.value?.seasons??[],
    gravity:gravity.value?.items.flatMap(item=>{
      const date=sourceDay(item.start)
      return date&&item.members.length>=2?[{id:item.id,title:item.title,date,source:item.source,members:item.members}]:[]
    })??[],
  }),[video.items,latest.events,badge.value,gravity.value])
  const {result,failed,retry}=useUnitAnalysis(input,ids,today)
  const selected=ids.map(id=>memberIndex.get(id)!).filter(Boolean)
  const concept=result?t(concepts[result.concept]):''
  const title=uiCopy(name)||t('가상 디멘션')
  const partial=[videoStatus,latestStatus,badge.status,gravity.status].some(status=>!['live','retained'].includes(status))
  function toggle(id:MemberId) {
    setIds(previous=>previous.includes(id)?previous.filter(item=>item!==id):previous.length<8?[...previous,id]:previous)
    setStatus('')
  }
  async function download(kind:'png'|'motion'){
    if(!result || operation.current)return
    const scope=new AbortController()
    operation.current=scope
    setBusy(kind);setStatus('')
    try{
      const {saveUnitArtwork}=await import('./coverExport')
      scope.signal.throwIfAborted()
      const file=await saveUnitArtwork({title,concept,label:t('가상 디멘션 · 팬 스튜디오'),date:today,theme,
        fonts:[asset('fonts/ui-sans.woff2'),...(locale==='ja'?[asset('fonts/ui-ja.woff2')]:[])],
        members:selected.map(member=>({id:member.id,name:memberName(member,locale),accent:member.room.accent,url:asset(portraitPath(member.id))})),
      },kind,scope.signal)
      if(scope.signal.aborted)return
      saveFile(`24TH-DIMENSION-${ids.join('-')}.${file.extension}`,file.blob)
      setStatus(kind==='png'?'가상 앨범 커버를 저장했어요':'모션 포토카드를 저장했어요')
    }catch{
      if(!scope.signal.aborted)setStatus(kind==='png'?'커버 PNG를 만들 수 없어요':'모션 저장을 시작할 수 없어요 · PNG 저장 가능')
    }finally {
      if(operation.current===scope){operation.current=null;if(!scope.signal.aborted)setBusy(undefined)}
    }
  }

  return <section className="dimension-studio" aria-label={t('가상 디멘션 스튜디오')}>
    <SectionTitle tag="DIMENSION STUDIO" title={t('가상 디멘션 스튜디오')}/>
    <div className="dimension-setup">
      <fieldset disabled={Boolean(busy)} className="dimension-picker"><legend>{t('멤버 {0}명 선택 · 2–8명',ids.length)}</legend>
        <div>{members.map(member=><button key={member.id} type="button" className="button outline"
          aria-pressed={ids.includes(member.id)} disabled={ids.length>=8&&!ids.includes(member.id)}
          onClick={()=>toggle(member.id)}>{member.id} {memberName(member,locale)}</button>)}</div>
      </fieldset>
      <label className="field"><span>{t('가상 유닛 이름')}</span><input maxLength={44} value={name} disabled={Boolean(busy)}
        onChange={event=>{setName(event.target.value);setStatus('')}}/></label>
    </div>
    {ids.length<2?<p role="status">{t('멤버를 두 명 이상 선택해 주세요')}</p>:
      !result&&<p role={failed?'alert':'status'}>{t(failed?'디멘션 점수를 계산할 수 없어요':'디멘션 점수를 계산하는 중')}
        {failed&&<button type="button" className="button outline" onClick={retry}>{t('다시 계산')}</button>}</p>}
    {result && <div className="dimension-layout">
      <figure className="dimension-cover">
        <span className="mini-meta">{t('가상 디멘션 · 팬 스튜디오')}</span>
        <h3>{title}</h3>
        <div className="dimension-grid" data-members={selected.length}>{selected.map(member=><div key={member.id}>
          <LazyImage src={portraitPath(member.id)} alt={memberName(member,locale)} label={member.id} accent={member.room.accent}/>
          <small>{memberName(member,locale)}</small>
        </div>)}</div>
        <figcaption>{concept} · {dateText(today)}</figcaption>
      </figure>
      <div className="dimension-results">
        <div className="dimension-score"><span>{t('기록 기반 시너지')}</span><strong>{result.points}<small>/100</small></strong></div>
        <progress value={result.points} max={100} aria-label={t('기록 기반 시너지')}/>
        <small>{t('전체 {0}개 멤버 쌍 중 공동 기록 {1}개 쌍',result.pairs,result.supported)}</small>
        <dl>{unitChannels.map(channel=><div key={channel}><dt>{t(metrics[channel])}</dt><dd>{result.counts[channel]}</dd></div>)}</dl>
        <div><span className="mini-meta">{t('추천 콘셉트')}</span><h3>{concept}</h3></div>
        <p className="feed-note">{t('공개 기록에서 두 사람 이상이 함께 등장한 항목을 집계한 가상 점수예요')}</p>
        {partial && <p className="feed-note">{t('아직 불러오는 기록이 있어 현재 자료 기준으로 계산했어요')}</p>}
        <div className="inline-actions">
          <button type="button" className="button primary" disabled={Boolean(busy)} onClick={()=>void download('png')}>
            <Download aria-hidden size={16}/>{t(busy==='png'?'커버를 만드는 중':'가상 앨범 커버 PNG 저장')}</button>
          <button type="button" className="button outline" disabled={Boolean(busy)} onClick={()=>void download('motion')}>
            <Film aria-hidden size={16}/>{t(busy==='motion'?'모션 포토카드를 만드는 중':'5초 모션 포토카드 저장')}</button>
        </div>
        {status&&<p role="status">{t(status)}</p>}
      </div>
    </div>}
    {result?.evidence.length ? <section className="dimension-evidence"><h3>{t('계산에 사용한 기록')}</h3>
      <ul>{result.evidence.map(item=><li key={`${item.kind}/${item.id}`}><small>{dateText(item.date)} · {t('{0}명',item.shared)} · {t(metrics[item.kind])}</small>
        <EvidenceLink item={item}/></li>)}</ul></section>:null}
  </section>
}
