import * as T from 'three'

// Linear HDR probe. Bake the broad light sources analytically into Three's CubeUV
// layout, including the 1px gutters. No six-camera capture or PMREM render targets.
export function lightProbe(day: boolean, backWindow: boolean) {
  const width = 336,
    height = 128
  const data = new Uint16Array(width * height * 4)
  const half = T.DataUtils.toHalfFloat
  const v = new T.Vector3()
  const rough = [0.15, 0.21, 0.305, 0.4, 0.533, 0.667, 0.8, 1]
  for (let level = 0; level < rough.length; level++) {
    const size = level ? 16 : 32
    const smear = rough[level] ** 2
    for (let face = 0; face < 6; face++) {
      const left = Math.max(0, level - 1) * 48 + (face % 3) * size
      const top = 4 * (32 - size) + (face > 2 ? size : 0)
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const u = (2 * (x - 0.5)) / (size - 2) - 1,
            t = (2 * (y - 0.5)) / (size - 2) - 1
          switch (face) {
            case 0:
              v.set(1, t, u)
              break
            case 1:
              v.set(-u, 1, -t)
              break
            case 2:
              v.set(-u, t, 1)
              break
            case 3:
              v.set(-1, t, -u)
              break
            case 4:
              v.set(-u, -1, t)
              break
            default:
              v.set(u, t, -1)
          }
          v.normalize()
          const a = backWindow ? v.z : -v.x,
            b = backWindow ? v.x : v.z
          const window =
            a > 0
              ? (Math.exp(-((b * b + (v.y - 0.14) ** 2 * 1.7) / (0.105 + 0.56 * smear))) *
                  (day ? 6.2 : 0.16) *
                  a) /
                (1 + 6 * smear)
              : 0
          const lamp =
            (Math.exp(-((1 - v.y * 0.8 - v.x * 0.6) / (0.018 + 0.46 * smear))) * (day ? 2.3 : 5.7)) /
            (1 + 19 * smear)
          const base = 0.29 + 0.12 * v.y
          const i = 4 * ((top + y) * width + left + x)
          data[i] = half(base + window * 0.93 + lamp)
          data[i + 1] = half(base * 0.87 + window + lamp * 0.65)
          data[i + 2] = half(base * 0.74 + window * 1.07 + lamp * 0.34)
          data[i + 3] = half(1)
        }
    }
  }
  const map = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.CubeUVReflectionMapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.colorSpace = T.LinearSRGBColorSpace
  map.needsUpdate = true
  return map
}

// Tileable tangent normals from the actual colour grain. Canvas Y runs downward.
export function relief(ctx: CanvasRenderingContext2D, strength: number) {
  const { width: w, height: h } = ctx.canvas,
    src = ctx.getImageData(0, 0, w, h).data
  const target = document.createElement('canvas')
  target.width = w
  target.height = h
  const c = target.getContext('2d')!,
    image = c.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (x + y * w) * 4
      const dx = (src[4 * (y * w + ((x + w - 1) % w))] - src[4 * (y * w + ((x + 1) % w))]) * strength
      const dy = (src[4 * (((y + 1) % h) * w + x)] - src[4 * (((y + h - 1) % h) * w + x)]) * strength
      const z = 127 / Math.sqrt(1 + dx * dx + dy * dy)
      image.data[i] = 128 + dx * z
      image.data[i + 1] = 128 + dy * z
      image.data[i + 2] = 128 + z
      image.data[i + 3] = 255
    }
  c.putImageData(image, 0, 0)
  return c
}
