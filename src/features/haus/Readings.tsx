import { wording } from '../../i18n/wording.js'
import { useMusic } from '../pulse15/feed'
import { RunningTotal } from '../pulse15/renders'
import { useEffect, useState } from 'react'
import { useLiveArchive } from '../live/useLiveArchive'
import { useArchivePulse } from '../live/useArchivePulse'
import { useObjektMinute } from '../live/useObjektMinute'
import { latestActivity, liveMeasurement } from '../../data/archivePulse'
import { featuredMusicVideos, isOfficialMusicVideo } from '../../data/pulseSources'
import { kstTimestamp } from '../../app/dates'
import type { Tune } from './Room'

// Subscribe only while this panel is open. The two clocks are independent.
export default function Readings({ play }: { play: (t: Tune) => void }) {
  const { value, retained } = useLiveArchive('home')
  const home = value?.kind === 'home' ? value : null
  const pulse = useArchivePulse(home?.pulseBase)
  const sample = useObjektMinute(home?.pulseBase)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    let timer = 0
    const resume = () => {
      clearInterval(timer)
      if (document.hidden) return
      setNow(Date.now())
      timer = window.setInterval(() => setNow(Date.now()), 15000)
    }
    resume()
    document.addEventListener('visibilitychange',resume)
    return () => {clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
  }, [])
  const rows = new Map<string, { id: string; title: string; views: number; at: string; late: boolean }>()
  const fast = liveMeasurement(pulse?.videos, now)
  const slow = liveMeasurement(home?.observations?.videos, now)
  const {speeds}=useMusic(fast,slow)
  const sources = [fast, slow]
  for (const source of sources)
    if (source)
      for (const row of source.value) {
        if (!isOfficialMusicVideo(row.title) && !featuredMusicVideos.some((v) => v.id === row.id)) continue
        if ((rows.get(row.id)?.at || '') >= source.at) continue
        const age = now - Date.parse(source.at)
        rows.set(row.id, {
          ...row,
          at: source.at,
          late: source === fast ? age > 150000 : retained || age > 2100000,
        })
      }
  for(const id of new Set([...featuredMusicVideos.map(x=>x.id),...rows.keys()])) {
    const entry=speeds.get(id)?.last
    if(entry&&entry.at>(rows.get(id)?.at||'')) rows.set(id,{...entry,late:now-Date.parse(entry.at)>18*60000})
  }
  const base = sample?.value,
    minute = base?.minute
  const delayed = base && now - Date.parse(base.through) > 150000
  const archive = latestActivity(
    pulse?.objekt?.chain === 'base' ? pulse.objekt : undefined,
    home?.activity?.chain === 'base' ? home.activity : undefined,
    now,
  )
  const daily = archive?.windows.find((w) => w.period === '24h')?.totals.minted
  return (
    <article>
      <div className="hpMeta">WAV　/　PULSE</div>
      <h2>Base Objekt 민팅</h2>
      {minute ? (
        <p>
          {kstTimestamp(minute.start)} 기준 1분간　<b>{minute.counts.minted.toLocaleString()}건</b>
        </p>
      ) : archive && daily != null ? (
        <p>
          {kstTimestamp(archive.through)} 기준 24시간　<b>{daily.toLocaleString()}건</b>
        </p>
      ) : (
        <p>검증된 민팅 집계가 아직 없어요</p>
      )}
      {base && (
        <p>
          마지막 확인 {kstTimestamp(base.through)}
          {base.retrying ? ' 수집기 재시도 중' : ''}
          {delayed ? ' 지연' : ''}
        </p>
      )}
      {sample?.failed && <p>새 기록을 불러오지 못해 마지막으로 확인한 수치를 보여드려요</p>}
      <a href="#/objekt/live">발행 민팅 열기</a>
      <h2>공식 MV 조회수</h2>
      {!rows.size && <p>확인된 조회수가 아직 없어요</p>}
      {[...rows.values()].map((row) => (
        <button className="heLine" key={row.id} onClick={() => play({ ch: 1, video: row.id })}>
          <span>{wording(row.title)}</span>
          {speeds.has(row.id)?<RunningTotal stats={speeds.get(row.id)!} compact/>:<b>{row.views.toLocaleString()} 회</b>}
          <small>
            {kstTimestamp(row.at)}
            {row.late ? ' 이전 기록' : ''}
          </small>
        </button>
      ))}
      <a href="#/home/os/pulse">뮤비 추이 보기</a>
    </article>
  )
}
