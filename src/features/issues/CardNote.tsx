import { useState } from 'react'
import { useToday } from '../../app/dates'
import type { Objekt } from '../../data/model'
import { useWav } from '../../app/wavState'
import { L } from '../os/common'
import { albumUrl } from './model'
import './issues.css'

function readNote(key: string) {
  try {
    const obj = JSON.parse(localStorage.getItem(key) || '{}')
    return {
      note: typeof obj.note === 'string' ? obj.note : '',
      date: typeof obj.date === 'string' ? obj.date : '',
    }
  } catch {
    return { note: '', date: '' }
  }
}
export default function CardNote({ item }: { item: Objekt }) {
  const day = useToday(),
    wav = useWav(),
    key = 'wav15.provenance.' + item.id
  const [data, change] = useState(() => readNote(key)),
    [status, report] = useState('')
  function save(remove = false) {
    try {
      if (remove) {
        localStorage.removeItem(key)
        change({ note: '', date: '' })
      } else localStorage.setItem(key, JSON.stringify(data))
      report(
        remove
          ? L('지웠어요', 'Deleted', '削除しました')
          : L('이 기기에 저장했어요', 'Saved on this device', '端末に保存しました'),
      )
    } catch {
      report(L('저장 공간을 확인해 주세요', 'Check device storage', '保存容量を確認してください'))
    }
  }
  return (
    <details className="weNote">
      <summary>{L('내 소장 기록', 'Personal notes', '所蔵メモ')}</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {wav.owned[item.id] && (
          <small>
            {L('소장 등록일', 'Marked owned', '登録日')}　{wav.owned[item.id]}
          </small>
        )}
        <label>
          {L('손에 들어온 날', 'Acquired on', '入手日')}
          <input
            type="date"
            max={day}
            value={data.date}
            onChange={(e) => {
              change({ ...data, date: e.target.value })
              report('')
            }}
          />
        </label>
        <label>
          {L('한 줄 메모', 'Personal note', 'メモ')}
          <textarea
            maxLength={600}
            value={data.note}
            rows={3}
            onChange={(e) => {
              change({ ...data, note: e.target.value })
              report('')
            }}
          />
        </label>
        <div className="weRow">
          <button type="submit" disabled={!data.date && !data.note.trim()}>
            {L('기록 저장', 'Save note', '保存')}
          </button>
          <button type="button" onClick={() => save(true)}>
            {L('메모와 날짜 지우기', 'Clear both', '記録を消す')}
          </button>
        </div>
        <span role="status">{status}</span>
        <a className="weLink" href={albumUrl() + '?edition=' + encodeURIComponent(item.id)}>
          {L('같은 시리즈 24인 보기', 'View all 24 slots', '24人の一覧へ')}
        </a>
      </form>
    </details>
  )
}
