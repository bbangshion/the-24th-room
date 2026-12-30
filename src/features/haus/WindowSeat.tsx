import { useEffect, useRef, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { L } from '../os/common'
import { times, type useWeather } from './weather'
import { droplets, W, H, panorama, traffic, deck, lanePosition } from './skyline'
import './window.css'

export function SeoulView({ day: sun, mode, choose, light, rain, setRain, linked, follow, sky, failed }: ReturnType<typeof useWeather>) {
  const [moving, move] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const time = useRef(0),
    ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    const sky = panorama(sun, light, rain),
      wet = rain ? droplets().canvas : undefined,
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
        if (wet) {
          const dy = ((time.current * 0.043) % 1) * H
          ctx.drawImage(wet, 0, dy, W, H)
          ctx.drawImage(wet, 0, dy - H, W, H)
        }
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
  }, [sun, light, rain, moving])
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
      <div className="hsHours" role="group" aria-label="서울 조명">
        {(Object.keys(times) as (keyof typeof times)[]).map((k) => (
          <button key={k} aria-pressed={mode === k} onClick={() => choose(k)}>
            {times[k]}
          </button>
        ))}
      </div>
      <div className="hsRow">
        <button aria-pressed={rain} onClick={() => setRain(!rain)}>
          창가에 비
        </button>
        <button onClick={() => move(!moving)}>{moving ? '차량 멈추기' : '차량 움직이기'}</button>
      </div>
      <p aria-live="polite">
        {mode === 'auto' ? '서울 시각' : '직접 선택'} {times[light]}
        {rain ? ' 비' : ''}　방 안의 조명도 함께 바뀌어요
      </p>
      <div className="hsRow">
        <button aria-pressed={linked} data-testid="seoul-weather" onClick={()=>follow(!linked)}>{L('서울 날씨 연동','Seoul weather','ソウルの天気')}</button>
        {linked&&<span role="status">{sky?sky.c.toFixed(1)+' °C    '+new Date(sky.at+32400000).toISOString().slice(11,16)+' KST':
          failed?L('서울 시각으로 연출 중','Using Seoul time','ソウル時間で表示'):L('확인 중','Checking','確認中')}</span>}
      </div>
      <small>{L('서울의 강수와 밤낮을 반영해요  직접 비를 켜면 연동이 꺼져요','Seoul rain and daylight. Manual rain turns sync off.','ソウルの雨と昼夜を反映  手動の雨で同期を解除')}　<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></small>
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
          Instagram에서 열기
        </a>
        <div className="hsGesture" aria-hidden="true" />
      </div>
      <p>제작자가 직접 담은 화면으로 숫자는 캡처한 날 기준이에요</p>
    </section>
  )
}
