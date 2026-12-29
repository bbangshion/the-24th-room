import { useState } from 'react'
import { memberIndex, members } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import type { Tune } from './Room'
import { commit, useHaus } from './store'
import { removeUpload, saveUpload, usePictures } from './photos'
import { readPair } from './signedPrint'

export function SignedPair({ play }: { play: (t: Tune) => void }) {
  const { signed = [], stand = 1 } = useHaus()
  const photos = usePictures(signed)
  const [selected, select] = useState(0)
  const [zoom, enlarge] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, note] = useState('')
  const [member, choose] = useState<MemberId | ''>('')
  const idx = Math.min(selected, Math.max(0, signed.length - 1))
  const active = signed[idx]
  const label = (id: MemberId) => id + '　' + memberIndex.get(id)?.ko
  const drop = (id: string) => removeUpload(id).catch(() => undefined)
  async function add(file: File, pair: boolean) {
    if (busy) return
    if (pair && signed.length && !window.confirm('현재 전시한 사인 폴라를 내리고 두 장을 새로 불러올까요?'))
      return
    setBusy(true)
    note('사진을 준비하고 있어요.')
    const added: typeof signed = []
    try {
      const entries = pair ? await readPair(file) : [{ memberId: member, photo: file }]
      for (const entry of entries) {
        if (!entry.memberId) throw Error()
        added.push({ memberId: entry.memberId, imageUrl: await saveUpload(entry.photo, true) })
      }
      const next = pair ? added : [...signed, ...added]
      if (next.length > 2 || !commit(() => ({ signed: next }))) throw Error()
      if (pair) for (const old of signed) void drop(old.imageUrl)
      select(pair ? 0 : next.length - 1)
      enlarge(false)
      choose('')
      note('내 방 수납장에 전시했어요.')
    } catch {
      await Promise.all(added.map((item) => drop(item.imageUrl)))
      note('불러오지 못했어요. 파일 형식과 기기 저장 공간을 확인하세요.')
    } finally {
      setBusy(false)
    }
  }
  function remove() {
    if (!active || busy || !window.confirm('이 폴라를 전시에서 내리고 이 브라우저에 저장한 사본을 지울까요?'))
      return
    if (!commit(() => ({ signed: signed.filter((_, i) => i !== idx) })))
      return note('저장 공간을 확인하세요.')
    void drop(active.imageUrl)
    select(0)
    enlarge(false)
    note('전시에서 내렸어요.')
  }
  return (
    <section className="hsSigned">
      <div className="hsSignedHeading">
        <i>Signed Polaroids</i>
        <span>0{signed.length}　/　02</span>
      </div>
      <div className={'hsPrints' + (zoom ? ' focus' : '')}>
        {signed.length === 0 ? (
          <p>
            직접 간직한 사인 폴라 두 장을
            <br />
            수납장 위에 나란히 세워 보세요.
          </p>
        ) : (
          signed.map((s, i) =>
            zoom && idx !== i ? null : (
              <button
                key={s.imageUrl}
                type="button"
                aria-pressed={idx === i}
                onClick={() => {
                  select(i)
                  enlarge(!zoom)
                  note('')
                }}
              >
                {photos[i] ? (
                  <img src={photos[i]} alt={label(s.memberId) + ' 사인 폴라'} />
                ) : (
                  <small>사진을 불러올 수 없으면 다시 등록해 주세요.</small>
                )}
                <span>{label(s.memberId)}</span>
              </button>
            ),
          )
        )}
      </div>
      {active && (
        <div className="hsRow">
          <select
            aria-label="수납장 위 폴라 위치"
            value={stand}
            disabled={busy}
            onChange={(e) => {
              const pos = +e.target.value
              note(commit(() => ({ stand: pos })) ? '전시 위치를 옮겼어요.' : '위치를 저장할 수 없어요.')
            }}
          >
            {['왼쪽', '중앙', '오른쪽'].map((label, i) => (
              <option value={i} key={i}>
                받침대 · {label}
              </option>
            ))}
          </select>
          {signed.length === 2 && (
            <button
              disabled={busy}
              onClick={() => {
                if (commit((s) => ({ signed: s.signed?.slice().reverse() }))) {
                  select(1 - idx)
                  note('두 폴라의 자리를 바꿨어요.')
                } else note('위치를 저장할 수 없어요.')
              }}
            >
              좌우 교체
            </button>
          )}
        </div>
      )}
      {active && (
        <div className="hsRow">
          <button onClick={() => enlarge(!zoom)}>{zoom ? '나란히 보기' : '크게 보기'}</button>
          <button onClick={() => play({ ch: 2, member: active.memberId })}>
            {memberIndex.get(active.memberId)?.ko} 직캠
          </button>
          <button disabled={busy} onClick={remove}>
            내리기
          </button>
        </div>
      )}
      <small>이 브라우저에만 저장해요. 포토존 공유 사진에는 나오지 않아요.</small>
      {message && <p role="status">{message}</p>}
      <div className="hsSignedFiles">
        <button
          type="button"
          disabled={busy}
          onClick={(e) => e.currentTarget.parentElement?.querySelector('input')?.click()}
        >
          폴라 두 장 불러오기
        </button>
        <input
          hidden
          type="file"
          aria-label="사인 폴라 묶음"
          accept=".json,application/json"
          onChange={(ev) => {
            const file = ev.target.files?.[0]
            ev.target.value = ''
            if (file) void add(file, true)
          }}
        />
        {signed.length < 2 && (
          <details>
            <summary>사진 한 장씩 추가</summary>
            <select
              aria-label="멤버 선택"
              value={member}
              onChange={(e) => choose(e.target.value as MemberId)}
            >
              <option value="">멤버 선택</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {label(m.id)}
                </option>
              ))}
            </select>
            <input
              type="file"
              aria-label="개별 사인 폴라"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy || !member}
              onChange={(ev) => {
                const file = ev.target.files?.[0]
                ev.target.value = ''
                if (file) void add(file, false)
              }}
            />
          </details>
        )}
      </div>
    </section>
  )
}
