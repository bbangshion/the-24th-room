import {MagnetTools} from './Daily176'
import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowDown } from 'lucide-react'
import { members } from '../../data/catalog'
import { printUrl } from './collection'
import { useHaus, update } from './store'
import { spaces, magnets, type Room } from './plan'
import { sound } from './foley'
import './homeControls.css'

export function MagnetBoard({ open }: { open: (id: string) => void }) {
  const ids = magnets(useHaus().magnets)
  return (
    <>
      <div className="hsMagnets">
        {ids.map((id) => (
          <button key={id} onClick={() => open('face-' + id)}>
            <img loading="lazy" src={printUrl(id)} alt="" />
            {id}　{members.find((m) => m.id === id)?.ko}
          </button>
        ))}
      </div>
      <MagnetTools open={open}/>
      <details className="hsSwap">
        <summary>사진 바꾸기</summary>
        {ids.map((id, i) => (
          <label key={i}>
            {i + 1}번 사진
            <select
              value={id}
              onChange={(ev) => {
                const selected = members.find((m) => m.id === ev.target.value)
                if (!selected) return
                const next = [...ids]
                const previous = next.indexOf(selected.id)
                if (previous !== -1) next[previous] = id
                next[i] = selected.id
                update(() => ({ magnets: next }))
                sound('frame')
              }}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}　{m.ko}
                </option>
              ))}
            </select>
          </label>
        ))}
      </details>
    </>
  )
}

const stops: Room[] = ['entry', 'lobby', 'gallery', 'hall', 'lounge', 'kitchen', 'mine', 'balcony']
export function Lift({ from, arrive }: { from: Room; arrive: (r: Room) => void }) {
  const [floor, setFloor] = useState(stops.indexOf(from) + 1)
  const [goal, setGoal] = useState(0)
  const latest = useRef(arrive)
  latest.current = arrive
  useEffect(() => {
    if (!goal) return
    const direction = Math.sign(goal - floor)
    const id = setTimeout(
      () => {
        if (direction) setFloor((v) => v + direction)
        else latest.current(stops[goal - 1])
      },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : direction ? 205 : 400,
    )
    return () => clearTimeout(id)
  }, [goal, floor])
  const Icon = goal > floor ? ArrowUp : ArrowDown
  return (
    <div className="hsLift">
      <div className="hsPlate" aria-live="polite">
        <small>THE 24TH　/　HAUS</small>
        <strong>
          {!!goal && goal !== floor && <Icon size={22} />}0{floor}
        </strong>
        <span>{goal === 0 ? '층 선택' : goal === floor ? '도착' : spaces[stops[goal - 1]] + ' 이동 중'}</span>
      </div>
      <div className="hsStops">
        {stops.map((r, i) => (
          <button
            key={r}
            aria-current={floor === i + 1 ? 'location' : undefined}
            aria-pressed={goal === i + 1}
            disabled={!!goal || r === from}
            onClick={() => {
              sound('switch')
              setGoal(i + 1)
            }}
          >
            <b>0{i + 1}</b>
            {spaces[r]}
          </button>
        ))}
      </div>
    </div>
  )
}
