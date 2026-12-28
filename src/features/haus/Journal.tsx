import { memberIndex } from '../../data/catalog'
import { memberAlbums, printUrl, recordCover, artist } from './collection'
import type { MemberTheme } from './MemberSuite'
import { editions } from './folio'
import './journal.css'

export function Journal({ theme, open }: { theme: MemberTheme; open: (id: string) => void }) {
  const m = memberIndex.get(theme.memberId)!
  const rows = memberAlbums(m.id).reverse()
  return (
    <article className="hsJournal">
      <div className="hsJCover">
        <img alt={m.ko} src={printUrl(m.id)} />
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
      <h2>참여 음반 · {rows.length}</h2>
      {rows.map((r) => (
        <button className="hsJRecord" key={r.id} onClick={() => open('album-' + r.id)}>
          <img loading="lazy" src={recordCover(r.id)} alt="" />
          <span>
            <b>{r.title}</b>
            <small>
              {artist(r)}　·　{r.date}
            </small>
          </span>
          <span aria-hidden>›</span>
        </button>
      ))}
    </article>
  )
}
