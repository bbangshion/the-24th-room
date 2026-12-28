import { useEffect, useRef, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { W, H, panorama, traffic, deck, lanePosition } from './skyline'
import './window.css'

export function SeoulView({ day }: { day: boolean }) {
  const [sun, light] = useState(day)
  const [moving, move] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const time = useRef(0),
    ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    const sky = panorama(sun),
      cars = deck.map((_, k) => traffic(sun, k))
    let frame = 0,
      prev = 0
    function draw(now: number) {
      if (prev === 0 || now - prev >= 1000 / 30 - 1) {
        if (prev) time.current += Math.min(100, now - prev) / 1000
        prev = now
        ctx.drawImage(sky.canvas, 0, 0)
        cars.forEach((lane, i) => {
          const x = lanePosition(i, time.current) * W
          ctx.drawImage(lane.canvas, x, deck[i] - 14)
          ctx.drawImage(lane.canvas, x - W, deck[i] - 14)
        })
      }
      if (moving && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function change() {
      cancelAnimationFrame(frame)
      prev = 0
      if (!document.hidden) draw(performance.now())
    }
    change()
    document.addEventListener('visibilitychange', change)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', change)
    }
  }, [sun, moving])
  return (
    <section className="hsView">
      <div className="hsRiverHead">
        <span>SEOUL</span>
        <i>Han River</i>
      </div>
      <canvas
        aria-label="한강 위 다리의 양방향 차선, 왼쪽 남산서울타워와 오른쪽 롯데월드타워"
        width={W}
        height={H}
        ref={ref}
      />
      <div className="hsRiverLabel">
        <span>남산서울타워</span>
        <span>한강</span>
        <span>롯데월드타워</span>
      </div>
      <div className="hsRow">
        <button aria-pressed={sun} onClick={() => light(true)}>
          낮
        </button>
        <button aria-pressed={!sun} onClick={() => light(false)}>
          밤
        </button>
        <button onClick={() => move(!moving)}>{moving ? '차량 멈추기' : '차량 움직이기'}</button>
      </div>
      <p>HAUS에서 재구성한 서울 풍경이에요. 낮과 밤은 이 창에서만 바뀌어요.</p>
    </section>
  )
}
export function CreatorPhone() {
  return (
    <section className="hsPhone">
      <div className="hsDevice">
        <div className="hsLens" aria-hidden="true" />
        <a
          aria-label="제작자 인스타그램 @bbangshion 열기"
          target="_blank"
          rel="noopener noreferrer"
          href="https://www.instagram.com/bbangshion/"
        >
          <img
            width="803"
            height="805"
            src={asset('media/haus/creator.webp')}
            alt="딸기소보로 @bbangshion 인스타그램 프로필과 게시물 미리보기"
          />
        </a>
        <div className="hsByline">
          FROM A WAV <span>THE 24TH</span>
        </div>
        <a
          className="hsPhoneLink"
          target="_blank"
          rel="noopener noreferrer"
          href="https://www.instagram.com/bbangshion/"
        >
          Instagram에서 열기　↗
        </a>
        <div className="hsGesture" aria-hidden="true" />
      </div>
      <p>제작자가 제공한 화면이에요. 수치는 캡처 당시 기준이에요.</p>
    </section>
  )
}
