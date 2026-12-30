import { useState } from 'react'
import { type Pair, cachedDelay, keyOf, timeAt } from './angles'
import { clock } from '../haus/moments'
import { L } from '../os/common'
export function Cameras({
  pair,
  id,
  seconds,
  swap,
  home,
}: {
  pair: Pair
  id: string
  seconds: number
  swap: (n: number, at: number, start: number) => void
  home: () => void
}) {
  const [delay, move] = useState(() => cachedDelay(pair) ?? 0)
  const [problem, set] = useState(false)
  const toFocus = id === pair.master.id
  const other = toFocus ? pair.focus : pair.master
  const [calibrated, mark] = useState(() => cachedDelay(pair) !== null)
  const offset = delay > 0 ? '+' + delay : String(delay)
  const target = timeAt(seconds, toFocus, delay)
  const time = clock(Math.max(0, Math.floor(seconds)))
  function adjust(value: number) {
    const next = Math.max(-180, Math.min(180, value))
    move(next)
    mark(true)
    try {
      localStorage.setItem(keyOf(pair), String(next))
      set(false)
    } catch {
      set(true)
    }
  }
  return (
    <div className="weAngles">
      <p>
        {L('보고 있는 장면', 'Current view', '現在の画面')}　
        {toFocus ? L('전체 무대', 'Full stage', '全体') : pair.focus.name}　{time}
      </p>
      <button className="arFull arAccent" onClick={() => swap(other.list, other.at, target)}>
        <span>
          {toFocus
            ? pair.focus.name + ' ' + L('직캠', 'focus', 'チッケム')
            : L('전체 무대', 'Full stage', '全体')}
        </span>
        <b>{clock(target)}</b>
      </button>
      <p>
        {L(
          '영상 시작점이 다르면 직캠 기준으로 시간을 맞춰 주세요  전환 후에도 원래 목록 순서대로 이어져요',
          'Match the focus camera if its start differs  Playback continues in the original order',
          '開始位置が違う場合は個人映像を調整してください　元のリスト順で続きます',
        )}
      </p>
      <p>
        {calibrated
          ? L('직캠 시차', 'Focus offset', '個人映像の差')
          : L('같은 초부터 시작', 'Same elapsed time', '同じ秒数から開始')}
        　{offset} s
      </p>
      <div className="arBar">
        {[-5, -1, 1, 5].map((n) => (
          <button key={n} onClick={() => adjust(delay + n)}>
            {n > 0 ? '+' : ''}
            {n} s
          </button>
        ))}
      </div>
      <div className="arBar">
        <button onClick={() => adjust(0)}>{L('0초로', 'Reset', 'リセット')}</button>
        <button onClick={home}>{L('그대로 보기', 'Keep view', 'このまま見る')}</button>
      </div>
      {problem && <p role="status">{L('이번에만 적용해요', 'Only for this visit', '今回のみ')}</p>}
    </div>
  )
}
