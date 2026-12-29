import { ArrowUpRight } from 'lucide-react'
import { asset } from '../../data/DataSyncService'
import { useEntry } from './entryState'
import './portal.css'

export default function HausIndicator() {
  const { dot } = useEntry()
  return (
    <>
      <img src={asset('media/haus/mark.webp')} className="hsSeal" alt="" width={19} height={25} />
      {dot && <b role="img" aria-label="새 소식 있음" />}
    </>
  )
}

export function Portal() {
  const e = useEntry()
  return (
    <>
      <a className="wrap hausGate" data-day={e.day} href="#/home/haus/lobby">
        <span className="hausArch" aria-hidden>
          <i>
            <img alt="" src={asset('media/haus/mark.webp')} />
          </i>
        </span>
        <div className="gateType">
          <small>
            tripleS　 /　 {e.day ? 'DAYLIGHT' : 'AFTER HOURS'}　 /　 CH.0{e.channel}
          </small>
          <strong>
            THE 24TH <em>HAUS</em>
          </strong>
          <span>
            택배 {e.deliveries}　·　시그널 {e.progress}/3　·　{e.rotation.ko}
            {e.birthday ? ' 생일' : ''}
          </span>
        </div>
        <div className="gateDiscs" aria-hidden>
          {['albums/access', 'haus/dream-drip', 'haus/lit-pop'].map((id) => (
            <img key={id} alt="" loading="lazy" decoding="async" src={asset('media/' + id + '.webp')} />
          ))}
        </div>
        <ArrowUpRight aria-label="입장" />
      </a>
      {e.again && (
        <a className="wrap hsAgain" href="#/home/haus/lobby?panel=arena&return=1">
          {e.again} ↗
        </a>
      )}
    </>
  )
}
