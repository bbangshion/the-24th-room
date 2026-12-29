import { useState } from 'react'
import { useHaus, commit } from './store'
import { kstDay } from '../../app/dates'
import { wings, noOf, signOf, type Wing } from './museum'
import { sound } from './foley'
function ticket(dates: Record<string, string>) {
  const page = document.createElement('canvas')
  page.width = 1080
  page.height = 1500
  const c = page.getContext('2d')
  if (!c) return
  c.fillStyle = '#ece4ce'
  c.fillRect(0, 0, 1080, 1500)
  c.fillStyle = '#233f36'
  c.fillRect(36, 36, 1008, 1428)
  c.fillStyle = '#eeddb1'
  c.font = '32px sans-serif'
  c.fillText('THE 24TH    /    HAUS                                     10    OF    10', 94, 136)
  c.font = 'italic 118px Georgia,serif'
  c.fillText('Museum Pass', 85, 290, 890)
  c.font = '32px sans-serif'
  c.fillText('tripleS     ·     열 개의 전시관을 모두 둘러본 WAV에게', 94, 383, 885)
  wings.forEach((w, i) => {
    const y = 485 + i * 86
    c.fillStyle = '#ac9975'
    c.fillRect(92, y - 55, 896, 2)
    c.fillStyle = '#e7c893'
    c.font = 'italic 34px Georgia'
    c.fillText(noOf(w), 99, y)
    c.font = '32px Georgia,serif'
    c.fillStyle = '#f7f1e4'
    c.fillText(signOf(w), 204, y)
    c.font = '29px monospace'
    c.fillText(dates[w.id], 787, y)
  })
  c.fillStyle = '#e7c893'
  c.font = '26px sans-serif'
  c.fillText('FROM A WAV                           SEOUL    /    THE 24TH PLATFORM', 94, 1403, 890)
  const a = document.createElement('a')
  a.href = page.toDataURL('image/png')
  a.download = 'HAUS-museum-pass.png'
  a.click()
}
export function MuseumPass({ wing, open }: { wing?: Wing; open: (id: string) => void }) {
  const visits = useHaus().museumVisits || {}
  const remaining = wings.filter((w) => !visits[w.id])
  const [error, failed] = useState(false)
  return (
    <div className="hmPass">
      <div>
        <small>MUSEUM PASS</small>
        <strong>
          관람 도장 {wings.length - remaining.length} / {wings.length}
        </strong>
      </div>
      {wing && !visits[wing.id] ? (
        <button
          className="hot"
          onClick={() => {
            const ok = commit((s) => ({ museumVisits: { ...s.museumVisits, [wing.id]: kstDay() } }))
            if (ok) sound('frame')
            failed(!ok)
          }}
        >
          관람 도장 찍기
        </button>
      ) : remaining.length ? (
        <button onClick={() => open('wing-' + remaining[0].id)}>{noOf(remaining[0])}관 이어 보기</button>
      ) : (
        <button className="hot" onClick={() => ticket(visits)}>
          기념권 저장
        </button>
      )}
      {error && <span role="alert">기기 저장 공간을 확인하세요.</span>}
    </div>
  )
}
