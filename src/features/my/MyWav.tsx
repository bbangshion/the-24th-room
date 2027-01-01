import {L} from '../os/common'
import {useRoll} from '../records/roll'
import BackupDiff from '../records/BackupDiff'
import SectionArt from '../../components/SectionArt'
import "../exhibition/section.css"
import './section.css'
import {registerCopy as addCaptions} from '../../i18n/locale'
import '../../i18n/v6-copy'
import { memberName, nameFor } from '../../i18n/records'
import { t } from '../../i18n/locale'
import { Download, Heart, Upload } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { dateText, dayCount, useToday } from '../../app/dates'
import { saveFile, savePrint } from '../../app/export'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { setSince, toggleFavorite, useWav } from '../../app/wavState'
import type { WavState } from '../../app/wavState'
import { Empty, Eyebrow, Heading, Modal, SectionTitle, Select, TextLink, formatted, styleVar } from '../../components/ui'
import { memberIndex, members } from '../../data/catalog'

const Memories=lazy(()=>import('../issues/Memories'))
const SavedShows=lazy(()=>import('../records/SavedShows'))
const Atelier=lazy(()=>import('../atelier/Atelier'))
const Trade=lazy(()=>import('../trade/TradeCard'))
const Share=lazy(()=>import('../share/WavShare'))
const Recap70=lazy(()=>import('../wav70/Recap'))
const EraJournal=lazy(()=>import('../era/EraReplay').then(module=>({default:module.EraJournal})))
const byYear=(values:Record<string,string>,year:string)=>Object.values(values).filter(date=>year==='all'||date.startsWith(year)).length
function Recap() {
  const wav=useWav()
  const today=useToday()
  const [released,setReleased]=useState(false)
  const [error,setError]=useState('')
  const current=today.slice(0,4)
  const [year,setYear]=useState(current)
  const previous=[...new Set([current,...[...Object.values(wav.owned),...Object.values(wav.stamps),...Object.values(wav.watched)].map(date=>date.slice(0,4)),...(wav.since?[wav.since.slice(0,4)]:[])])].sort().reverse()
  const stat=[[t('소장 Objekt'),byYear(wav.owned,year)],[t('관람한 전시실'),byYear(wav.stamps,year)],[t('시청한 영상'),byYear(wav.watched,year)]] as const
  const picks=wav.favorites.map(id=>nameFor(id)).join(' ')
  return <section className="recap-section"><SectionTitle tag="YEAR IN REVIEW" title={t('덕질 RECAP')}><Select label={t('집계 연도')} value={year} onChange={value=>{setYear(value);setReleased(false)}} choices={[...previous.map(value=>[value,t('{0}년',value)] as const),['all',t('전체 기록')]]}/></SectionTitle>
    <Suspense fallback={<progress/>}><Recap70 key={year} year={year}/></Suspense>
    <div className="recap-card"><div><Eyebrow>{year==='all'?'ALL TIME':`${year} MY WAV`}</Eyebrow><h3>WAV Recap</h3><p>{picks || t('최애 설정에서 멤버를 고를 수 있어요')}</p></div>
      <dl>{stat.map(([label,count])=><div key={label}><dt>{label}</dt><dd>{formatted(count)}</dd></div>)}</dl><span>THE 24TH PLATFORM</span></div>
    <div className="inline-actions"><button type="button" className="button primary" onClick={async()=>{
      const response=await savePrint(`WAV-RECAP-${year}.png`,'WAV Recap',year==='all'?'ALL TIME MY WAV':`${year} MY WAV`,[
        ...stat.map(([label,value]):[string,string]=>[label,formatted(value)]),[t('입덕일'),wav.since?dateText(wav.since):t('기록 없음')],[t('최애'),picks || t('기록 없음')],
      ],'THE 24TH PLATFORM CREATED BY @bbangshion')
      setReleased(response);setError(response?'':'이 기기에서 PNG를 만들 수 없어요')
    }}><Download size={17} aria-hidden/>{t('RECAP PNG 저장')}</button>{released&&<p className="feed-note" role="status">{t('RECAP PNG를 만들었어요')}</p>}{error&&<p role="alert">{t(error)}</p>}</div>
  </section>
}
const Personal=lazy(()=>import('../issues/Personal'))
function Backup() {
  const [copy,setDraft]=useState<import('../issues/portable').Draft|null>(null)
  const draft=copy?.data
  async function restore(mode:'merge'|'replace'){
    try{
      if(!copy)return
      const {applyLocalCopy}=await import('../issues/portable')
      applyLocalCopy(copy,mode);setDraft(null);setError('')
      setNotice(mode==='merge'?'백업 기록을 합쳤어요':'백업 기록을 복원했어요')
    }catch{setError(L('복원할 공간과 파일을 확인해 주세요','Check the file and storage space','ファイルと空き容量をご確認ください'));setDraft(null)}
  }
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const today=useToday()
  return <section className="backup-section"><SectionTitle tag="LOCAL BACKUP" title={t('개인 기록 백업')}/><p>{t('내 기록을 JSON으로 내려받거나 다른 기기에서 복원할 수 있어요')}</p>
    <p>{L('이 파일에는 책갈피와 메모, 월간 화보 기록, 공연 순간과 전시 즐겨찾기가 들어가요  개인 사진과 공연 일기는 이 기기에 남아요','Includes shelf notes, personal issues, concert moments and exhibition bookmarks. Private uploads and diary entries stay on this device.','本棚のメモ、月刊誌、ライブの瞬間、展示のお気に入りを含みます　個人写真と日記は端末に残ります')}</p>
    <p>{L('방 배치와 조명, 방문 도장, 무대 시점, 소장품과 편지도 담겨요','Room settings, stamps, views, keepsakes and letters are included','部屋の設定、スタンプ、視点、グッズや手紙も含まれます')}</p><p>{L('음원과 사진 원본은 이 기기에 남아요','Audio and original photos stay on this device','音源と写真原本は端末に残ります')}</p>
    <div className="inline-actions"><button type="button" className="button outline" onClick={async()=>{
      try{const {makeLocalCopy}=await import('../issues/portable')
      saveFile(`MY-WAV-${today}.json`,new Blob([makeLocalCopy()],{type:'application/json'}));setNotice('백업 파일을 만들었어요');setError('')}
      catch{setNotice('');setError(L('파일 용량과 저장 공간을 확인해 주세요','Check backup size and free space','空き容量をご確認ください'))}
    }}><Download aria-hidden size={17}/>{t('JSON 백업')}</button><label className="button outline upload-input"><Upload aria-hidden size={17}/>{t('JSON 가져오기')}<input type="file" accept=".json,application/json" aria-label={t('JSON 가져오기')} onChange={async event=>{
      const file=event.target.files?.[0];event.target.value='';if(!file)return
      setError('');setNotice('')
      if(file.size>6_000_000){setError('6MB 이하의 MY WAV 백업 파일을 선택해 주세요');return}
      try{const {readLocalCopy}=await import('../issues/portable');setDraft(readLocalCopy(await file.text()))}catch{setError('MY WAV에서 내보낸 올바른 JSON 파일을 선택해 주세요')}
    }}/></label></div>
    {notice&&<p className="feed-note" role="status">{t(notice)}</p>}{error&&<p className="feed-note" role="alert">{t(error)}</p>}
    {draft&&<Modal label={t('MY WAV 기록 복원')} onClose={()=>setDraft(null)}><p>{t('최애')+ ' '}{draft.favorites.length}{t('명 · 소장')+ ' '}{Object.keys(draft.owned).length}{t('점 · 관람')+ ' '}{Object.keys(draft.stamps).length}{t('실 · 시청')+ ' '}{Object.keys(draft.watched).length}{t('개')}</p>
      {copy?.extras&&<p>HAUS　{Object.keys(copy.extras.books).length}　/　{L('월간 기록','Months','月別記録')}　{Object.keys(copy.extras.volume.months).length}</p>}<BackupDiff other={draft}/><p>{t('백업으로 교체를 선택하면 이 기기에 있는 기록을 파일의 내용으로 바꿔요')}</p>
      <div className="inline-actions"><button type="button" className="button primary" onClick={()=>void restore('merge')}>{t('현재 기록에 합치기')}</button>
        <button type="button" className="button outline" onClick={()=>void restore('replace')}>{t('백업으로 교체')}</button></div>
    </Modal>}
  </section>
}
export default function MyWav({route}:{route:IntranetRoute}) {
  const wav=useWav(), today=useToday()
  const {ids}=useRoll()
  const stamps=Object.keys(wav.stamps).length
  const owned=Object.keys(wav.owned).length
  const watched=Object.keys(wav.watched).length
  return <div className="wrap page my-page"><Heading art={<SectionArt kind="my"/>} tag="PERSONAL ARCHIVE" title="My WAV" description={t('내가 WAV가 된 날부터 차곡차곡. 이 브라우저에 남긴 기록이에요')}/>
    <div className="inline-actions"><a className="button outline" href="./My-Four.html" onClick={()=>{
        try {
          const picks = wav.favorites.length===4 ? wav.favorites : []
          sessionStorage.setItem('the24th.myfour.fromWav',JSON.stringify(picks))
        } catch { /* MY FOUR also works with manual selection */ }
      }}>MY FOUR</a><a className="button primary" href="#/home/haus/mine">HAUS 내 방</a><a className="button outline" href="#/home/haus/mine?panel=wall">포토월 설정</a></div>
    <nav className="tabs route-tabs" aria-label={t('MY WAV 메뉴')}><a href={href('my')} aria-current={!route.part?'page':undefined}>{t('내 기록')}</a>
      <a href="#/my/memories" aria-current={route.part==='memories'?'page':undefined}>{L('공연 일기','Concert diary','公演日記')}</a>
      <a href="#/home/collection">{L('소장 앨범','Collection','コレクション')}</a>
      <a href={href('archive','photos',{saved:'1'})}>{L('내 사진첩','My album','マイアルバム')} {ids.length.toLocaleString()}</a>
      <a href={href('my','atelier')} aria-current={route.part==='atelier'?'page':undefined}>{t('포토카드 스튜디오')}</a>
      <a href={href('my','share')} aria-current={route.part==='share'||route.part==='shared'?'page':undefined}>{t('내 전시와 컬렉션 공유')}</a>
      <a href={href('my','trade')} aria-current={route.part==='trade'?'page':undefined}>{t('Objekt 교환표')}</a></nav>
    {route.part==='memories'?<Suspense fallback={<progress/>}><Memories/></Suspense>:route.part==='trade'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><Trade key={route.query.toString()} fromCatalog={route.query.get("draft")==="catalog"}/></Suspense>:
      route.part==='atelier'?<Suspense fallback={<p className="feed-note">{t('기록을 불러오는 중')}</p>}><Atelier/></Suspense>:
      route.part==='share'||route.part==='shared'?<Suspense fallback={<p className="feed-note">{t('기록을 불러오는 중')}</p>}>
        <Share key={route.query.toString()+route.part} token={route.part==='shared'?route.query.get('share') ?? 'invalid':undefined} exhibitionId={route.query.get('exhibition')}/>
      </Suspense>:<>
    <Suspense fallback={null}><Personal initial={route.query.get('volume')||''}/></Suspense>
    <div className="my-layout"><section className="my-settings"><SectionTitle tag="MY PROFILE" title={t('최애와 입덕일')}/>
      <div className="my-since"><label className="field"><span>{t('입덕일')}</span><input type="date" value={wav.since} onChange={event=>setSince(event.target.value)} max={today}/></label>
        <strong>{wav.since?`D+${formatted(dayCount(wav.since,today))}`:t('입덕일 선택')}</strong></div>
      <div className="fav-list" role="group" aria-label={t('최애 멤버 복수 선택')}>{members.map(member=>{
        const on=wav.favorites.includes(member.id)
        return <button key={member.id} type="button" aria-pressed={on} style={styleVar('--member-accent',member.room.accent)} onClick={()=>toggleFavorite(member.id)}><span>{member.id}</span>{memberName(member)}{on&&<Heart fill="currentColor" size={14} aria-hidden/>}</button>
      })}</div>
      <ul className="record-links">{[[t('Objekt 소장'),owned,href('objekt','owned')],[t('전시실 관람'),stamps,href('exhibition')],[t('시청 완료'),watched,href('media','watched')],[t('영상 보관함'),Object.keys(wav.saved).length,href('media','saved')]].map(([label,count,url])=><li key={label}><a href={String(url)}><span>{label}</span><strong>{formatted(Number(count))}</strong></a></li>)}</ul>
    </section><Recap/></div>
    <section className="ticket-shelf"><SectionTitle tag="TICKET STUBS" title={t('내 관람권')}><TextLink href={href('exhibition')}>{t('관람권 발급')}</TextLink></SectionTitle>
      {wav.tickets.length?<div className="ticket-grid">{wav.tickets.map(ticket=><article key={ticket.id} className="ticket-paper"><Eyebrow>{ticket.id}</Eyebrow><h3>{ticket.nickname}</h3><p>{dateText(ticket.date)} {ticket.room ? memberIndex.get(ticket.room)?.room.title || ticket.room : t('전체 전시')}</p><span>{ticket.visits} / 24</span></article>)}</div>:<Empty>{t('발급한 관람권이 여기에 모여요')}</Empty>}
    </section><Suspense fallback={null}><EraJournal/></Suspense><Suspense fallback={null}><SavedShows/></Suspense><Backup/></>}
  </div>
}

addCaptions({
  "내가 WAV가 된 날부터 차곡차곡. 이 브라우저에 남긴 기록이에요": [
    "My days as a WAV, saved in this browser",
    "WAVになった日から、このブラウザに残した記録", "WAV가 된 날부터 이 브라우저에 남긴 내 기록이에요"
  ]
})
