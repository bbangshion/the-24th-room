import {L} from '../os/common'
import { useRef, useState, type PointerEvent } from 'react'
import { RotateCw, Undo2, Redo2, Check, Eye } from 'lucide-react'
import { members } from '../../data/catalog'
import { commit, useHaus } from './store'
import {
  original,
  safeDesign,
  box,
  fixed,
  furniture,
  items,
  problem,
  nearby,
  wallFittings,
  themes,
  walls,
  floors,
  fabrics,
  type Design,
  type Item,
  type Placement,
} from './furnishing'
import { printUrl } from './collection'
import './designRoom.css'

export type Preview = { design: Design; view: 'front' | 'bed' | 'poster' | 'desk' }
const tabs = ['배치', '마감', '포스터', '보관함']
const positions = ['전시대', '침대', '포스터', '책상']
const choices = ['front', 'bed', 'poster', 'desk'] as const
const equal = (a: Design, b: Design) => JSON.stringify(a) === JSON.stringify(b)
function rect(r: { x: number; z: number; w: number; d: number }) {
  return {
    width: (r.w / 4.12) * 100 + '%',
    height: (r.d / 5.52) * 100 + '%',
    left: ((r.x - r.w / 2) / 4.12 + 0.5) * 100 + '%',
    top: ((r.z - r.d / 2) / 5.52 + 0.5) * 100 + '%',
  }
}
export default function DesignRoom({
  onTry,
  done,
  webgl, initialTab=0,
}: {
  onTry: (v?: Preview) => void
  done: () => void
  initialTab?:number
  webgl: boolean
}) {
  const home = useHaus()
  const [initial] = useState(() => safeDesign(home.decor))
  const [history, set] = useState({ seq: [initial], at: 0 })
  const [tab, go] = useState(initialTab),
    [id, pick] = useState<Item>('bed')
  const [name, rename] = useState(''),
    [msg, say] = useState(''),
    [sample, view] = useState(-1)
  const [unit,step]=useState(5)
  const [compare,toggle]=useState(false)
  const [snap,enableSnap]=useState(false)
  const [ghost, drag] = useState<Design>()
  const [suggestion, offer] = useState<Design>()
  const gesture = useRef<
    { key: number; x: number; y: number; start: Placement; unit: number; id: Item } | undefined
  >(undefined)
  const d = history.seq[history.at],
    show = ghost ?? d
  const presets = Array.isArray(home.presets) ? home.presets.slice(0, 6) : []
  const [pending, ask] = useState<number>()
  function change(next: Design, moving?: Item) {
    offer(undefined)
    const reason = problem(next, moving)
    if (reason) {
      if (moving) {
        const fit = nearby(next, moving)
        if (fit && !equal(fit, d) && !problem(fit)) offer(fit)
      }
      say(reason)
      return
    }
    say('')
    if (equal(next, d)) return
    const seq = [...history.seq.slice(0, history.at + 1), next].slice(-51)
    set({ seq, at: seq.length - 1 })
  }
  function patch(p: Partial<Design>) {
    change({ ...d, ...p })
  }
  function poster(p: Partial<Design['poster']>) {
    patch({ poster: { ...d.poster, ...p } })
  }
  function preview(n: number) {
    view(n)
    onTry(n < 0 ? undefined : { design: d, view: choices[n] })
  }
  function save() {
    if (!equal(initial, safeDesign(home.decor))) {
      say('다른 창에서 방이 바뀌었어요 보관함에 저장한 뒤 다시 열어주세요')
      return
    }
    if (!commit(() => ({ decor: d }))) {
      say('기기 공간이 부족해요 배치를 저장하지 못했어요')
      return
    }
    done()
  }
  function candidate(i: Item, p: Placement) {
    const r = box(i, p)
    const clamp = (x: number, n: number) => Math.max(-n, Math.min(n, Math.round(x * 1000) / 1000))
    return {
      ...d,
      layout: { ...d.layout, [i]: { q: p.q, x: clamp(p.x, 2.05 - r.w / 2), z: clamp(p.z, 2.67 - r.d / 2) } },
    }
  }
  function move(dx: number, dz: number, q = 0) {
    const p = d.layout[id]
    change(candidate(id, { x: p.x + dx, z: p.z + dz, q: (p.q + q) % 4 }), id)
  }
  function slide(e: PointerEvent, end = false) {
    const g = gesture.current
    if (!g || g.key !== e.pointerId) return
    const a = (e.clientX - g.x) * g.unit,
      b = (e.clientY - g.y) * g.unit
    const snapAxis=(x:number)=>snap?Math.round(x*100/unit)*unit/100:x
    const next =
      Math.hypot(a, b) < Math.min(.02,unit/200) ? d : candidate(g.id, { x: snapAxis(g.start.x + a), z: snapAxis(g.start.z + b), q: g.start.q })
    if (end) {
      gesture.current = undefined
      drag(undefined)
      change(next, g.id)
    } else drag(next)
  }
  function store(index = -1) {
    if (index < 0 && presets.length >= 6) return
    const next = [...presets]
    if (index < 0) {
      next.push({ name: name.trim() || '내 방 ' + (presets.length + 1), design: d })
    } else next.splice(index, 1)
    if (commit(() => ({ presets: next }))) {
      rename('')
      ask(undefined)
      say(index < 0 ? '보관함에 넣었어요 방에 놓으려면 적용을 눌러주세요' : '프리셋을 삭제했어요')
    } else say('저장할 공간이 부족해요')
  }
  const bad = ghost && problem(ghost, id)
  const contact=bad||msg||''
  const p = show.poster
  const paint = (key: 'wall' | 'floor' | 'linen', label: string, palette: string[]) => (
    <div className="hrSwatches">
      <b>
        {label} {d[key] + 1}
      </b>
      <div>
        {palette.map((color, i) => (
          <button
            key={i}
            aria-label={label + ' ' + (i + 1)}
            aria-pressed={d[key] === i}
            onClick={() => patch({ [key]: i })}
          >
            <i style={{ background: color }} />
          </button>
        ))}
      </div>
    </div>
  )
  if (sample >= 0)
    return (
      <div className="hrStrip">
        {positions.map((label, i) => (
          <button aria-pressed={sample === i} onClick={() => preview(i)} key={label}>
            {label}
          </button>
        ))}
        <button className="hot" onClick={() => preview(-1)}>
          편집 계속
        </button>
      </div>
    )
  return (
    <div className="hr">
      <div className="hrTabs">
        {tabs.map((label, i) => (
          <button
            key={label}
            aria-pressed={tab === i}
            onClick={() => {
              go(i)
              say('')
              ask(undefined)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="hrPlan">
          <div className="hrMap">
            {compare&&items.map(k=><span aria-hidden key={k} data-original={k} className="ghost176" style={rect(box(k,initial.layout[k]))}/>)}
            {wallFittings.map(r => (
              <i key={r.name} title={r.name} aria-hidden="true" data-contact={contact.includes(r.name)} style={rect(r)} />
            ))}
            {fixed.map((r) => (
              <div key={r.name} data-contact={contact.includes(r.name)} style={rect(r)}>
                {r.name === '조명' ? '' : r.name}
              </div>
            ))}
            {[...items].reverse().map((i) => (
              <button
                type="button"
                key={i}
                data-part={i}
                data-contact={i!==id&&contact.includes(furniture[i][0])} data-bad={!!bad && i === id}
                aria-label={furniture[i][0]}
                aria-pressed={id === i}
                style={rect(box(i, show.layout[i]))}
                onClick={() => { if (i !== id) { say(''); offer(undefined) }; pick(i) }}
                onPointerDown={(e) => {
                  if (gesture.current || e.button !== 0) return
                  pick(i)
                  say('')
                  e.currentTarget.setPointerCapture(e.pointerId)
                  gesture.current = {
                    key: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    start: d.layout[i],
                    unit: 4.12 / e.currentTarget.parentElement!.clientWidth,
                    id: i,
                  }
                }}
                onPointerMove={(e) => slide(e)}
                onPointerUp={(e) => slide(e, true)}
                onLostPointerCapture={(e) => {
                  if (gesture.current?.key === e.pointerId) {
                    gesture.current = undefined
                    drag(undefined)
                  }
                }}
              >
                <span style={{ transform: 'rotate(' + -show.layout[i].q * 90 + 'deg)' }}>
                  {i === 'desk' ? '책상' : furniture[i][0]}
                </span>
              </button>
            ))}
          </div>
          <div className="hrTools">
            <small>4.12 × 5.52 m</small>
            <select
              aria-label="가구 선택"
              value={id}
              onChange={(e) => {
                pick(e.target.value as Item)
                say('')
              }}
            >
              {items.map((i) => (
                <option value={i} key={i}>
                  {furniture[i][0]}
                </option>
              ))}
            </select>
            <button onClick={() => move(0, 0, 1)}>
              <RotateCw size={16} />
              90° 회전
            </button>
            <div className="hrPad">
              {[L('위','Up','上'), L('왼쪽','Left','左'), L('오른쪽','Right','右'), L('아래','Down','下')].map((direction, i) => (
                <button
                  key={i}
                  aria-label={direction +' '+unit+'cm'}
                  onClick={() => move([0,-1,1,0][i]*unit/100,[-1,0,0,1][i]*unit/100)}
                >
                  <span className="plainStep205">{direction}</span>
                </button>
              ))}
            </div>
            <small>
              끌어서 이동
              <br />
              화살표로 {unit}cm씩
            </small>
          </div>
        </div>
      )}
      {tab===0&&<section className="steps176">
       <div className="hsRow">{[1,5,10].map(n=><button key={n} aria-pressed={unit===n} onClick={()=>step(n)}>{n} cm</button>)}
       <button aria-pressed={snap} onClick={()=>enableSnap(!snap)}>{L('눈금 맞춤','Snap','グリッド')}</button>
       <button aria-pressed={compare} onClick={()=>toggle(!compare)}>{L('원래 위치','Original positions','元の位置')}</button></div>
       <small>{L('중심 기준','From room center','部屋の中心から')}　X {Math.round(show.layout[id].x*1000)/10}　Z {Math.round(show.layout[id].z*1000)/10} cm　/　{show.layout[id].q*90}°</small>
      </section>}
      {tab === 1 && (
        <>
          <div className="hrThemes">
            {themes.map(([label, wall, floor, linen, kelvin]) => (
              <button key={label} onClick={() => patch({ wall, floor, linen, kelvin })}>
                <i
                  style={{
                    background:
                      'linear-gradient(104deg,' +
                      walls[wall] +
                      ' 43%,' +
                      floors[floor] +
                      ' 43% 68%,' +
                      fabrics[linen] +
                      ' 68%)',
                  }}
                />
                {label}
              </button>
            ))}
          </div>
          {paint('wall', '벽지', walls)}
          {paint('floor', '바닥재', floors)}
          {paint('linen', '침구', fabrics)}
          <label>
            조명 색온도 {d.kelvin} K
            <input
              aria-label="색온도"
              type="range"
              min="2600"
              max="5400"
              step="100"
              value={d.kelvin}
              onChange={(e) => patch({ kelvin: +e.target.value })}
            />
          </label>
        </>
      )}
      {tab === 2 && (
        <>
          <div className="hrPoster" style={{ backgroundColor: walls[d.wall] }}>
            {p.member ? (
              <img
                src={printUrl(p.member)}
                alt={p.member}
                style={{
                  height: p.size * 0.942 + '%',
                  left: p.x + '%',
                  top: p.y + '%',
                  transform: 'translate(-' + p.x + '%,-' + p.y + '%)',
                  borderColor: ['#65422e', '#efe5d5', '#292727'][p.frame],
                }}
              />
            ) : (
              <b>음반장 위 벽</b>
            )}
          </div>
          <select
            aria-label="포스터 사진"
            value={p.member}
            onChange={(e) => poster({ member: e.target.value as Design['poster']['member'] })}
          >
            <option value="">사진 선택 비우기</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} {m.ko}
              </option>
            ))}
          </select>
          {p.member && (
            <>
              <div className="hrStrip">
                {['월넛', '아이보리', '먹색'].map((f, i) => (
                  <button key={f} aria-pressed={p.frame === i} onClick={() => poster({ frame: i })}>
                    {f}
                  </button>
                ))}
              </div>
              {(['x', 'y', 'size'] as const).map((k, i) => (
                <label key={k}>
                  {['좌우', '높이', '크기'][i]} {p[k]}%
                  <input
                    aria-label={['좌우', '높이', '크기'][i]}
                    type="range"
                    min={k === 'size' ? 40 : 0}
                    max={100}
                    value={p[k]}
                    onChange={(e) => poster({ [k]: +e.target.value })}
                  />
                </label>
              ))}
            </>
          )}
        </>
      )}
      {tab === 3 && (
        <>
          <p>배치와 마감, 포스터만 이 기기에 저장하고 포토월과 개인 사진은 그대로 둬요</p>
          <div className="hrStrip">
            <input
              maxLength={22}
              placeholder="프리셋 이름"
              aria-label="프리셋 이름"
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
            <button disabled={presets.length >= 6} onClick={() => store()}>
              저장 {presets.length}/6
            </button>
          </div>
          {presets.map((s, i) => (
            <div className="hrStrip" key={i}>
              <b>{s.name}</b>
              <button
                onClick={() => {
                  change(safeDesign(s.design))
                  go(0)
                }}
              >
                불러오기
              </button>
              <button onClick={() => (pending === i ? store(i) : ask(i))}>
                {pending === i ? '삭제 확인' : '삭제'}
              </button>
            </div>
          ))}
        </>
      )}
      <div role="status">
        {bad || msg || '적용 전에는 현재 방이 바뀌지 않아요'}
        {suggestion && msg && !bad && tab === 0 && <button className="hrFit" onClick={() => change(suggestion)}>가까운 빈자리로 이동</button>}
      </div>
      <div className="hrActions">
        <button
          aria-label="되돌리기"
          disabled={history.at === 0}
          onClick={() => {
            say('')
            set({ ...history, at: history.at - 1 })
          }}
        >
          <Undo2 size={17} />
        </button>
        <button
          aria-label="다시 실행"
          disabled={history.at + 1 === history.seq.length}
          onClick={() => {
            say('')
            set({ ...history, at: history.at + 1 })
          }}
        >
          <Redo2 size={17} />
        </button>
        <button onClick={() => change(original())}>기본값</button>
        {webgl && (
          <button onClick={() => preview(tab === 2 ? 2 : tab === 1 ? 1 : id === 'desk' && tab === 0 ? 3 : 0)}>
            <Eye size={15} />
            미리보기
          </button>
        )}
        <button className="hot" onClick={save}>
          <Check size={16} />
          적용
        </button>
      </div>
    </div>
  )
}
