import { MuseumPass } from './MuseumPass'
import { MuseumNotes } from './MuseumNotes'
import { useHaus } from './store'
import type { Tune } from './Room'
import { asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { printUrl } from './collection'
import { noOf, signOf, wings, type Wing } from './museum'
import './museum.css'
type Props = { play: (t: Tune) => void; wing?: Wing; panel: string; open: (id: string) => void }
export default function Museum({ wing, panel, open, play }: Props) {
  const visits = useHaus().museumVisits
  if (panel === 'notes' && wing)
    return (
      <div className="hm">
        <small>
          {noOf(wing)} / {signOf(wing)}
        </small>
        <h2>{wing.name}</h2>
        <p>{wing.line}</p>
        <MuseumPass wing={wing} open={open} />
        <div className="hmLinks">
          <button onClick={() => open(wing.link)}>{wing.action}</button>{' '}
          <button onClick={() => open('museum')}>전시관 지도</button>
        </div>
        <MuseumNotes wing={wing} open={open} play={play} />
      </div>
    )
  return (
    <div className="hm">
      <div className="hmHead">
        <div>
          <small>THE 24TH　 /　 MUSEUM</small>
          <h2>열 개의 전시관</h2>
        </div>
        <button onClick={() => open('gallery')}>본관으로</button>
      </div>
      <MuseumPass open={open} />
      <div className="hmGrid">
        {wings.map((w) => (
          <button
            key={w.id}
            aria-label={noOf(w) + ' ' + w.name + ' 입장'}
            aria-current={wing === w ? 'location' : undefined}
            onClick={() => open('wing-' + w.id)}
          >
            <img loading="lazy" src={asset(w.cover)} alt="" style={{ background: w.tone }} />
            <span>
              <small>
                {noOf(w)}　{signOf(w)}
              </small>
              <strong>{w.name}</strong>
              {(wing === w || visits?.[w.id]) && <em>{wing === w ? '관람 중' : '✓ 관람'}</em>}
            </span>
          </button>
        ))}
      </div>
      <h2>24명의 개인 공간</h2>
      <div className="hmPeople">
        {members.map((m) => (
          <button key={m.id} onClick={() => open(m.id)}>
            <img loading="lazy" src={printUrl(m.id)} alt="" />
            <small>{m.id}</small>
            {m.ko}
          </button>
        ))}
      </div>
    </div>
  )
}
