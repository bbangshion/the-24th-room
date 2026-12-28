import { DoorOpen, ArrowUpRight } from 'lucide-react'
import { useEntry } from './entryState'
import './portal.css'

export default function HausIndicator() {
  const { dot } = useEntry()
  return (
    <>
      <DoorOpen size={19} aria-hidden/>
      {dot && <b role="img" aria-label="새 소식 있음" />}
    </>
  )
}

export function Portal() {
  const e = useEntry()
  return (
    <a className="wrap hausGate" data-day={e.day} href="#/home/haus/lobby">
      <div className="hausArch" aria-hidden>
        <i>24</i>
      </div>
      <div>
        <small>
          {e.day ? 'DAYLIGHT' : 'AFTER HOURS'}　/　CH.0{e.channel}
        </small>
        <strong>
          THE 24TH <em>HAUS</em>
        </strong>
        <span>
          택배 {e.deliveries}　·　시그널 {e.progress}/3　·　{e.rotation.ko}
          {e.birthday ? ' ♡' : ''}
        </span>
      </div>
      <ArrowUpRight aria-hidden />
    </a>
  )
}
