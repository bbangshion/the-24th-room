import { wording } from '../../i18n/wording.js'
import { useState } from 'react'
import { useHaus, commit } from './store'
import { type Moment, momentId, slips, clock, sight, findSpot } from './moments'
import './moments.css'

export default function Moments({ watch }: { watch: (m: Moment) => void }) {
  const d = useHaus()
  const data = slips(d)
  const [remove, confirm] = useState('')
  const [error, setError] = useState(false)
  if (!data.length) return null
  function save(moments: Moment[]) {
    const ok = commit(() => ({ moments }))
    setError(!ok)
    if (ok) confirm('')
  }
  return (
    <section className="hsMoments" aria-label="남긴 순간">
      <h3>남긴 순간　{data.length}</h3>
      <small>이 기기에만 남겨요 한 장을 고정하면 홈에서도 볼 수 있어요</small>
      {error && <p role="alert">변경을 저장하지 못했어요 기기 저장 공간을 확인해 주세요</p>}
      {data
        .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
        .map((m) => {
          const ref = findSpot(m),
            key = momentId(m),
            v = sight(m.sight)
          return (
            <article key={key}>
              <header>
                <span>SEOUL　/　{ref ? 'DAY ' + ref.day : 'ANDLESS'}</span>
                <span>
                  {m.pinned ? '고정 ' : ''}
                  {m.date}
                </span>
              </header>
              <strong>{wording(m.title)}</strong>
              <div className="hsFields">
                <span>
                  좌석<b>{wording(m.seat)}</b>
                </span>
                <span>
                  장면<b>{clock(m.seconds)}</b>
                </span>
                <span>
                  시야<b>{v.cinema ? '대형 화면' : Number(v.zoom.toFixed(2)) + '×'}</b>
                </span>
              </div>
              {!ref && <p>목록에서 영상을 찾지 못했지만 관람 기록은 남겨뒀어요</p>}
              <div className="hsStubActions">
                {remove === key ? (
                  <>
                    <span>이 순간을 지울까요?</span>
                    <button onClick={() => confirm('')}>취소</button>
                    <button onClick={() => save(data.filter((x) => x !== m))}>지우기</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => watch(m)}>{ref ? '여기부터 보기' : '다른 무대 찾기'}</button>
                    <button
                      aria-pressed={!!m.pinned}
                      onClick={() => save(data.map((x) => ({ ...x, pinned: x === m && !x.pinned })))}
                    >
                      {m.pinned ? '고정 해제' : '고정'}
                    </button>
                    <button onClick={() => confirm(key)}>삭제</button>
                  </>
                )}
              </div>
            </article>
          )
        })}
    </section>
  )
}
