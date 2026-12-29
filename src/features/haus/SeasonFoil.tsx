import { useEffect, useRef, useState } from 'react'
import { foilSource, paintFoil, photographed, seasons, seasonColour } from './foil'
import { useSeasonIndex } from './useSeasonIndex'
import { members } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { useWav } from '../../app/wavState'
import './pack.css'
export function Foil({
  season,
  tab = false,
  mini = false,
}: {
  season: string
  tab?: boolean
  mini?: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = canvas.current!,
      im = new Image(),
      c = node.getContext('2d')
    if (!c) return
    c.clearRect(0, 0, node.width, node.height)
    c.fillStyle = seasonColour(season)
    c.font = 'bold ' + node.width * 0.16 + 'px sans-serif'
    c.textAlign = 'center'
    c.fillText(season, node.width / 2, node.height / 2, node.width * 0.95)
    im.onload = () => paintFoil(season)(c, node.width, node.height, im)
    im.src = foilSource(season)
    return () => {
      im.onload = null
    }
  }, [season, mini])
  return (
    <canvas
      ref={canvas}
      width={mini ? 198 : 396}
      height={mini ? 290 : 580}
      aria-hidden
      className={tab ? 'hsFoil hsTorn' : 'hsFoil'}
      data-season={season}
      data-source={photographed(season)}
    />
  )
}
export function SeasonRack({ open }: { open: (id: string) => void }) {
  const { objekts, counts: seed, ready } = useSeasonIndex()
  const { favorites } = useWav()
  const [subject, setSubject] = useState<MemberId>(favorites[0] || 'S01')
  const counts = new Map<string, number>(Object.entries(seed ?? {}))
  if (!seed && ready) for (const r of objekts) counts.set(r.season, (counts.get(r.season) || 0) + 1)
  return (
    <section className="hmPacks">
      <label>
        체험 멤버{' '}
        <select
          aria-label="팩 전시 멤버"
          value={subject}
          onChange={(e) => setSubject(e.target.value as MemberId)}
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id} {m.ko}
            </option>
          ))}
        </select>
      </label>
      <p>
        팩을 눌러 절취선을 뜯어 보세요. 도감에 등록된 시즌과 멤버로만 카드를 골라요. 소장 수량은 바뀌지
        않아요.
      </p>
      <div>
        {seasons.map((s) => (
          <button key={s} aria-label={s + ' 개봉 체험'} onClick={() => open('foil-' + s + '-' + subject)}>
            <span>
              <Foil season={s} mini />
            </span>
            <strong>{s}</strong>
            <small>{photographed(s) ? '실물 사진' : 'HAUS 디자인'}</small>
            <small>
              {ready ? '도감 ' + (counts.get(s)?.toLocaleString('ko-KR') ?? '—') + '종' : '도감 확인 중'}
            </small>
          </button>
        ))}
      </div>
    </section>
  )
}
