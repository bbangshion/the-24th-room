import { seats } from './arenaSeats'

// A reference plan with eight gates. Rotate nothing when changing camera.
// Sight markers follow the five scene viewpoints, not a ticketing inventory.
const point = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180
  return [180 + Math.sin(a) * r, 169 + Math.cos(a) * r]
}
const rings = Array.from({ length: 16 }, (_, i) => ({
  id: String.fromCharCode(65 + i) + '2',
  angle: -11.25 - i * 22.5,
}))
const markers = seats.map((s) => [180 + 4.7 * s.eye[0], 169 + 4.7 * s.eye[2]])
export function SeatPlan({ active, sit }: { active: number; sit: (n: number) => void }) {
  const marker = markers[active]
  return (
    <div className="arPlan">
      <div role="group" aria-label="서울 공연 가상 좌석도">
        <svg aria-hidden="true" viewBox="0 0 360 342">
          <circle cx="180" cy="169" r="161" fill="#16171c" stroke="#52535d" />
          {rings.map(({ id, angle }) => {
            const [x, y] = point(angle, 142)
            return (
              <g key={id}>
                <path
                  d={
                    'M' +
                    point(angle - 10, 140).join(' ') +
                    ' A140 140 0 0 0 ' +
                    point(angle + 10, 140).join(' ')
                  }
                  stroke={active === 0 && id === 'B2' ? '#806445' : '#383d48'}
                  strokeWidth={31}
                  fill="none"
                />
                <text x={x} y={y + 3} fill="#eee9db" fontSize="10" textAnchor="middle">
                  {id}
                </text>
              </g>
            )
          })}
          {Array.from({ length: 8 }, (_, i) => {
            const a = -22.5 - i * 45,
              [x, y] = point(a, 115)
            return (
              <g key={i}>
                <path
                  d={'M' + point(a, 125).join(' ') + ' L' + point(a, 155).join(' ')}
                  stroke="#9b927c"
                  strokeWidth="1.5"
                />
                <text textAnchor="middle" x={x} y={y + 3} fill="#ccbda6" fontSize="9">
                  G{i + 1}
                </text>
              </g>
            )
          })}
          <g fill="#343a49" stroke="#72788b">
            <rect x="102" y="79" width="156" height="32" rx="2" />
            <path d="M173 111h14v27h17v47h-48v-47h17z" />
            <path d="M95 112v100h9V112zm170 0v100h-9V112z" />
          </g>
          <text x="180" y="98" textAnchor="middle" fill="#faf9f7" fontSize="10" letterSpacing="2">
            STAGE
          </text>
          <text x="180" y="165" textAnchor="middle" fill="#c5cbdb" fontSize="10">
            돌출
          </text>
          {marker && (
            <path
              d={'M' + marker.join(' ') + ' L129 109 H231 Z'}
              fill="#ffdc9b"
              fillOpacity=".115"
              stroke="#e2c791"
              strokeWidth=".8"
              strokeDasharray="3 4"
            />
          )}
        </svg>
        {markers.map(([x, y], n) => {
          const dx = [-13, 5, 0, -18, 18][n],
            dy = [6, 7, 0, 0, 4][n]
          return (
            <button
              key={n}
              aria-label={'좌석도 · ' + seats[n].text}
              onClick={() => sit(n)}
              aria-pressed={active === n}
              style={{ left: (x + dx) / 3.6 + '%', top: (y + dy) / 3.42 + '%' }}
            >
              {['B2', '1층', '중앙', 'VIP', 'SSS'][n]}
            </button>
          )
        })}
      </div>
      <p>
        <strong>{active < 0 ? '자유 관람' : seats[active].text}</strong>　
        {[
          '무대와 돌출 무대, 오른쪽 2층 입구를 함께 볼 수 있어요.',
          '오른쪽 평대와 무대 계단을 옆에서 봐요.',
          '객석 한가운데에서 정면으로 봐요.',
          '돌출 무대를 왼쪽에서 가까이 봐요.',
          '앞줄에서 메인 스크린을 올려다봐요.',
        ][active] || '구역을 누르면 해당 시점으로 돌아가요.'}
      </p>
    </div>
  )
}
