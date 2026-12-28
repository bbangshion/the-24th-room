import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { limit } from './motion'

// The physical LED and the DOM view share the very same plane. The player remains
// a normal, interactive iframe. We never sample its pixels or replace it on zoom.
export const led = { x: 0, y: 6.4, z: -15.9, width: 14, height: 7.875 }
export function projection(player: HTMLDivElement) {
  const p = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const x = [0, 0, 0, 0],
    y = [0, 0, 0, 0],
    d = [0, 0, 0, 0]
  let left = 0,
    top = 0,
    right = 0,
    bottom = 0
  const output = { floor: 0, max: 3, top: 0, right: 0 }
  let last = ''
  let cached = ''

  function clear() {
    if (!last) return
    for (const k of ['--px', '--py', '--map']) player.style.removeProperty(k)
    last = ''
    cached = ''
  }
  function project(cam: PerspectiveCamera, height: number) {
    left = top = Infinity
    right = bottom = -Infinity
    for (let i = 0; i < 4; i++) {
      const v = p[i]
        .set(led.x + led.width * ((i % 2) - 0.5), led.y + height * (i < 2 ? 0.5 : -0.5), led.z)
        .applyMatrix4(cam.matrixWorldInverse)
      d[i] = -v.z
      x[i] = v.x / d[i]
      y[i] = -v.y / d[i]
      left = Math.min(left, x[i])
      right = Math.max(right, x[i])
      top = Math.min(top, y[i])
      bottom = Math.max(bottom, y[i])
    }
  }
  function pose(
    cam: PerspectiveCamera,
    w: number,
    h: number,
    zoom: number,
    pan: number,
    tilt: number,
    focus: boolean,
    high: boolean,
    local = false,
  ) {
    // In playback the camera is locked to the chosen seat. Keep the previous
    // projection while only the audience or the lightstick is moving.
    const key = [
      w,
      h,
      zoom,
      pan,
      tilt,
      focus,
      high,
      local,
      devicePixelRatio,
      cam.position.x,
      cam.position.y,
      cam.position.z,
    ].join('/')
    if (cached === key) return output
    cached = key
    cam.updateMatrixWorld()
    const cap = focus ? 0 : h >= 256 ? 52 : 0
    const gutter = Math.min(9, Math.max(0, (h - cap - 204) / 2))
    const roomY = h - cap - gutter * 2
    project(cam, led.height)
    const sx = right - left,
      sy = bottom - top
    const fit = Math.min((w - 14) / sx, roomY / sy)
    // Personal files can use a wider 3-panel sightline. Hosted embeds
    // keep the independent player size and interaction constraints below.
    const base = local
      ? Math.min(fit, (w * 0.356) / sx, (h * 0.43) / sy)
      : Math.min(fit, Math.max(224 / sx, Math.min((w * 0.69) / sx, Math.max(214, h * 0.51) / sy, fit * 0.78)))
    output.max = Math.max(1, Math.min(3, Math.floor((100 * fit) / base) / 100))
    let focal = focus ? fit : Math.min(fit, Math.max((local ? 104 : 206) / sx, base * zoom))
    // Keep small screens usable by extending the player in the vertical direction
    // when necessary. The source aspect is left to YouTube (letterbox, no crop).
    const nativeW = Math.ceil(limit(w * (high ? Math.min(devicePixelRatio, 2) : 1), 480, 1440) / 16) * 16
    let nativeH = (nativeW * 9) / 16
    // At an oblique seat increasing the frame height changes both the near and
    // the far edge. Re-project the corners, including the new perspective divide.
    const minHeight = local ? 0 : Math.min(203, roomY)
    for (let i = 0; i < 6; i++) {
      const span = (bottom - top) * focal
      if (span >= minHeight - 0.05) break
      nativeH = Math.ceil((nativeH * minHeight) / span)
      project(cam, (led.width * nativeH) / nativeW)
      focal = Math.min(focal, (w - 6) / (right - left), roomY / (bottom - top))
    }
    const vw = (right - left) * focal,
      vh = (bottom - top) * focal
    const padX = (w - vw) * 0.5,
      padY = Math.max(0, (h - cap - vh) * 0.5)
    const l = focus ? padX : limit(padX + pan * w, Math.min(padX, 6), Math.max(padX, 2 * padX - 6))
    const t = focus
      ? (h - vh) / 2
      : cap +
        limit(
          padY * (local ? 0.91 : 0.67) + tilt * h,
          Math.min(gutter, padY),
          Math.max(padY, 2 * padY - gutter),
        )
    const cx = l - left * focal,
      cy = t - top * focal
    cam.fov = MathUtils.radToDeg(2 * Math.atan(h / (2 * focal)))
    cam.setViewOffset(w, h, w * 0.5 - cx, h * 0.5 - cy, w, h)
    // Columns represent the camera-space pixel deltas before the perspective
    // divide. Keep w so oblique seats, including VIP, stay aligned at all corners.
    const z0 = d[0]
    for (let i = 0; i < 4; i++) {
      d[i] /= z0
      x[i] = (x[i] * focal + cx) * d[i]
      y[i] = (y[i] * focal + cy) * d[i]
    }
    const matrix = [
      (x[1] - x[0]) / nativeW,
      (y[1] - y[0]) / nativeW,
      0,
      (d[1] - 1) / nativeW,
      (x[2] - x[0]) / nativeH,
      (y[2] - y[0]) / nativeH,
      0,
      (d[2] - 1) / nativeH,
      0,
      0,
      1,
      0,
      x[0],
      y[0],
      0,
      1,
    ]
    const transform = 'matrix3d(' + matrix.map((n) => Number(n.toFixed(10))).join(',') + ')'
    if (last !== transform) {
      player.style.setProperty('--px', nativeW + 'px')
      player.style.setProperty('--py', nativeH + 'px')
      player.style.setProperty('--map', transform)
      last = transform
    }
    output.floor = t + vh
    output.top = t
    output.right = l + vw
    return output
  }
  return { clear, pose }
}
