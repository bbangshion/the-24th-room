import * as T from 'three'
import { deck, gates, lip, point, seatAngle, seatRadius, stairs, stepGoing, PI } from './arenaPath'

// Printed labels share one atlas. All signs sit flush with the masonry or seat.
export function wayfinding(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const pen = canvas.getContext('2d')!
  const xyz: number[] = [],
    uv: number[] = []
  function mark(
    index: number,
    a: number,
    r: number,
    y: number,
    width: number,
    height: number,
    bg: string,
    fg: string,
    text: string,
    size: number,
    front = false,
  ) {
    const x = (index % 2) * 512,
      v = Math.floor(index / 2) * 88
    pen.fillStyle = bg
    pen.fillRect(x, v, 512, 88)
    pen.fillStyle = fg
    pen.font = 'bold ' + size + 'px Arial, sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, x + 256, v + 46, 486)
    const p = point(a, r, y),
      dir = front ? 1 : -1
    for (const [u, w] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ]) {
      xyz.push(
        p.x + (u - 0.5) * width * Math.cos(a) * dir,
        y + (0.5 - w) * height,
        p.z - (u - 0.5) * width * Math.sin(a) * dir,
      )
      uv.push(
        (x + (index === 18 || index === 19 ? 159 + 194 * u : 3 + 506 * u)) / 1024,
        1 - (v + 2 + 84 * w) / 1024,
      )
    }
  }
  gates.forEach(({ a, id }, i) =>
    mark(
      i,
      a,
      lip + 15 * stepGoing - 0.178,
      deck + 2.48,
      2.27,
      0.332,
      '#d9b475',
      '#1c2229',
      'GATE   ' + id + '     /     2F',
      56,
    ),
  )
  stairs.forEach((a, i) => {
    if (a === 0) return mark(20, 0, 27.917, 8.764, 1.37, 0.244, '#202b35', '#e9e6ce', '중앙 계단', 53)
    const name = String.fromCharCode(65 + ((Math.round((-a * 8) / PI - 0.5) + 16) % 16)) + '2'
    mark(6 + i, a, 27.917, 8.764, 1.37, 0.244, '#202b35', '#e9e6ce', name + '　 관람석', 53)
  })
  mark(18, (-3 * PI) / 16, 28.17, 9.45, 0.417, 0.215, '#243141', '#fff4df', 'B2', 78)
  mark(19, seatAngle, seatRadius + 0.126, 9.2, 0.158, 0.064, '#e5e0d3', '#20262b', '171', 81)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 2
  const labels = new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide })
  scene.add(new T.Mesh(geo, labels))
  return (wait: number) => labels.color.setScalar(wait)
}
