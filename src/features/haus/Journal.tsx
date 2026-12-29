import { wording } from '../../i18n/wording.js'
import { usePrints } from './prints'
import { useWav, flagRoom } from '../../app/wavState'
import { useFeed } from '../../data/DataSyncService'
import { useToday } from '../../app/dates'
import { memberIndex } from '../../data/catalog'
import { memberAlbums, printUrl, recordCover, artist } from './collection'
import type { MemberTheme } from './MemberSuite'
import { editions } from './folio'
import './journal.css'

export function Journal({ theme, open }: { theme: MemberTheme; open: (id: string) => void }) {
  const m = memberIndex.get(theme.memberId)!
  const prints = usePrints()
  const { stamps } = useWav()
  const today = useToday()
  const events = useFeed('latest').value.events.filter(
    (e) => e.members.includes(m.id) && e.source && !['postponed', 'cancelled'].includes(e.status),
  )
  const recent = events
    .filter((e) => e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
  const next = events.filter((e) => e.date > today).sort((a, b) => a.date.localeCompare(b.date))[0]
  const rows = memberAlbums(m.id).reverse()
  return (
    <article className="hsJournal">
      <div className="hsJCover">
        <img
          alt={m.ko}
          src={prints[m.id].src}
          onError={(e) => {
            const url = printUrl(m.id)
            if (e.currentTarget.src !== url) e.currentTarget.src = url
          }}
        />
        <div>
          <small>
            {m.id}　/　{editions[m.id]?.stamp}
          </small>
          <h2>{m.ko}</h2>
          <p>{m.reveal} 공개</p>
          <button onClick={() => open('reading')}>첫 영상과 직캠</button>
          <button onClick={() => open('schedule')}>멤버 일정</button>
        </div>
      </div>
      <div className="hsRow">
        <button disabled={!!stamps[m.id]} onClick={() => flagRoom(m.id, true)}>
          {stamps[m.id] ? '관람 도장 ' + stamps[m.id] : '관람 도장 찍기'}
        </button>
        <a href="#/home/os/passport">WAV 패스포트</a>
      </div>
      {next && (
        <>
          <h2>다음 일정</h2>
          <a className="heLine" target="_blank" rel="noreferrer" href={next.source}>
            <small>{next.date}</small>
            <span>{wording(next.title)}</span>
          </a>
        </>
      )}
      <h2>최근 활동</h2>
      {recent.length ? (
        recent.map((e) => (
          <a key={e.id} className="heLine" href={e.source} rel="noreferrer" target="_blank">
            <small>{e.date}</small>
            <span>{wording(e.title)}</span>
          </a>
        ))
      ) : (
        <p>멤버가 확인된 최근 일정이 없어요</p>
      )}
      <h2>참여 음반 {rows.length}</h2>
      {rows.map((r) => (
        <button className="hsJRecord" key={r.id} onClick={() => open('album-' + r.id)}>
          <img loading="lazy" src={recordCover(r.id)} alt="" />
          <span>
            <b>{wording(r.title)}</b>
            <small>
              {artist(r)} {r.date}
            </small>
          </span>
        </button>
      ))}
    </article>
  )
}
