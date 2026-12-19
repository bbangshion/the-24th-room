import '../../i18n/v6-copy'
import { useState } from 'react'
import { LazyImage } from '../../components/ui'
import type { Objekt } from '../../data/model'
import { t, uiCopy } from '../../i18n/locale'
import { recordText } from '../../i18n/records'
import { foilClasses } from './HolographicObjektCard'
import { useOpticalRotation } from './useOpticalRotation'
import './optical-viewer.css'

const storage = 'the-24th-archive.objekt-engraving.v1'
const stamps = ['none', 'Archive', 'Keep', 'Trade'] as const
type Stamp = typeof stamps[number]
type Mark = { stamp: Stamp; memo: string }
const empty: Mark = {stamp:'none', memo:''}
const stampLabel: Record<Stamp, string> = {none:'스탬프 없음', Archive:'아카이브', Keep:'소장', Trade:'교환'}
const cleanMemo = (text: string) => Array.from(uiCopy(text.replace(/[\u0000-\u001f\u007f]/g, ' '))).slice(0,80).join('')
function readMarks(): [string, Mark][] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(storage) ?? '[]')
    if (!Array.isArray(rows)) return []
    return rows.slice(-256).flatMap(row => {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !row[1] ||
          !stamps.includes(row[1].stamp) || typeof row[1].memo !== 'string') return []
      return [[row[0], {stamp:row[1].stamp, memo:cleanMemo(row[1].memo)}]]
    })
  } catch { return [] }
}

export default function OpticalObjektViewer({item,readOnly}: { item: Objekt; readOnly: boolean }) {
  const [mark,setMark] = useState<Mark>(() => readOnly ? empty : readMarks().find(([id])=>id===item.id)?.[1] ?? empty)
  const [status,setStatus] = useState('')
  const rotation = useOpticalRotation()
  const foil = foilClasses.find(value => value.toLowerCase() === item.klass.trim().toLowerCase())?.toLowerCase() ?? 'standard'
  const front = item.original || item.image
  const alternate = foil === 'double' || foil === 'premier'
  function save() {
    const updated = { ...mark, memo: cleanMemo(mark.memo) }
    try {
      const rows = readMarks().filter(([id])=>id!==item.id)
      if (updated.memo || updated.stamp !== 'none') rows.push([item.id,updated])
      localStorage.setItem(storage,JSON.stringify(rows.slice(-256)))
      setMark(updated)
      setStatus('뒷면 메모를 저장했어요')
    } catch { setStatus('이 기기에서 메모를 저장할 수 없어요') }
  }
  return <div className="optical-viewer">
    <button type="button" className="optical-scene" data-foil={foil} data-back={rotation.back?'true':'false'}
      aria-label={t(rotation.back?'앞면 보기':'뒷면 보기')} aria-pressed={rotation.back} {...rotation.button}>
      <span className="optical-rotor">
        <span className="optical-side optical-front" aria-hidden={rotation.back}>
          <LazyImage as="span" src={front} backup={item.image} alt={recordText(item.title)} label={item.serial} accent={item.colour}/>
          {alternate && <span className="optical-lenticular" aria-hidden><LazyImage as="span"
            src={item.back || item.image || front} backup={front} alt="" label={item.serial} accent={item.colour}/></span>}
          <span className="holo-foil" aria-hidden/><span className="holo-glare" aria-hidden/>
        </span>
        <span className="optical-side optical-back" aria-hidden={!rotation.back}>
          {item.back ? <LazyImage as="span" src={item.back} alt={t('뒷면')} label={item.serial} accent={item.colour}/> :
            <span className="optical-paper"><small>THE 24TH PLATFORM</small><strong>Objekt</strong><small>{item.serial}</small></span>}
          {(mark.stamp!=='none' || mark.memo) && <span className="optical-mark">
            {mark.stamp!=='none' && <strong>{t(stampLabel[mark.stamp])}</strong>}{mark.memo && <span>{cleanMemo(mark.memo)}</span>}
          </span>}
        </span>
      </span>
    </button>
    <div className="inline-actions optical-actions"><button type="button" className="button outline" onClick={rotation.flip}>
      {t(rotation.back?'앞면 보기':'뒷면 보기')}</button><small>{t('가로로 끌거나 좌우 방향키로 돌리기')}</small></div>
    {rotation.back && !readOnly && <div className="optical-engraving">
      <label className="field"><span>{t('뒷면 스탬프')}</span><select value={mark.stamp}
        onChange={event=>{setMark({...mark,stamp:event.target.value as Stamp});setStatus('')}}>
        {stamps.map(stamp=><option key={stamp} value={stamp}>{t(stampLabel[stamp])}</option>)}</select></label>
      <label className="field"><span>{t('뒷면 메모')}</span><textarea rows={2} maxLength={80} value={mark.memo}
        onChange={event=>{setMark({...mark,memo:event.target.value});setStatus('')}}/></label>
      <button type="button" className="button outline" onClick={save}>{t('뒷면 각인 저장')}</button>
      {status && <small role="status">{t(status)}</small>}
    </div>}
  </div>
}
