import { useState } from 'react'
import { article12, day12, portrait12 } from './commencement'
import { userId } from './store'
const key = 'haus.graduation.S12.20261229:' + userId
function note() {
  try {
    return (localStorage.getItem(key) || '').slice(0, 240)
  } catch {
    return ''
  }
}
export function GradPrint({ onOpen }: { onOpen: () => void }) {
  const [failed, set] = useState(false)
  return (
    <button className="hrPortrait" onClick={onOpen}>
      {!failed && (
        <img
          referrerPolicy="no-referrer"
          alt="한림예고 졸업식에 참석한 곽연지"
          src={portrait12}
          onError={() => set(true)}
        />
      )}
      <span>S12　 /　 {day12}</span>
      <strong>연지야, 졸업 축하해!</strong>
    </button>
  )
}
export function Graduation({ showFilms }: { showFilms: () => void }) {
  const [error, fail] = useState(false)
  const [written, keep] = useState(note)
  const [draft, edit] = useState(written)
  const [status, tell] = useState('')
  const save = (v: string) => {
    try {
      if (v) localStorage.setItem(key, v)
      else localStorage.removeItem(key)
      keep(v)
      edit(v)
      tell(v ? '이 기기에 간직했어요.' : '편지를 지웠어요.')
    } catch {
      tell('저장 공간을 확인해 주세요.')
    }
  }
  return (
    <article className="hrGrad">
      <figure>
        <a href={article12} target="_blank" rel="noreferrer">
          {error ? (
            <span>졸업식 사진 원문 보기</span>
          ) : (
            <img
              alt="2026년 12월 29일 한림연예예술고등학교 졸업식의 곽연지"
              referrerPolicy="no-referrer"
              src={portrait12}
              onError={() => fail(true)}
            />
          )}
        </a>
        <figcaption>
          졸업식 현장 사진　
          <a href={article12} target="_blank" rel="noreferrer">
            디스패치 송효진 기자
          </a>
        </figcaption>
      </figure>
      <div>
        <small>S12　 /　 KWAK YEONJI</small>
        <h2>
          연지야, <br />
          졸업 축하해!
        </h2>
        <time dateTime="2026-12-29">{day12}　 한림연예예술고등학교</time>
        <p>
          교복을 입고 등교하던 아침도, 무대 위에서 환하게 웃던 저녁도 참 소중했어. 이제 연지가 써 내려갈 다음
          페이지도 WAV가 함께할게.
        </p>
        <em>With love, WAV</em>
        <label>
          나의 축하 편지
          <textarea
            maxLength={240}
            placeholder="연지에게 남기고 싶은 한마디"
            value={draft}
            onChange={(e) => {
              edit(e.target.value)
              tell('')
            }}
          />
        </label>
        <small>이 기기에만 저장되며 멤버에게 전송되지 않아요.</small>
        <div className="hrButtons">
          <button disabled={!draft.trim() || draft.trim() === written} onClick={() => save(draft.trim())}>
            편지 간직하기
          </button>
          {written && <button onClick={() => save('')}>삭제</button>}
          <button onClick={showFilms}>연지 상영표</button>
        </div>
        <div role="status">{status}</div>
      </div>
    </article>
  )
}
