import { memberIndex } from '../../data/catalog'
import type { MemberId } from '../../data/model'

// A private, offline transport. Only JPEG bytes and four corner pairs are
// accepted. No fetchable resource names or executable markup in the format.
export async function readPair(input: File) {
  if (input.size > 5_000_000) throw Error()
  const packet = JSON.parse(await input.text())
  if (packet?.format !== 'haus-pair-1' || !Array.isArray(packet.prints) || packet.prints.length !== 2)
    throw Error()
  const result: { memberId: MemberId; photo: File }[] = []
  for (const item of packet.prints) {
    const { memberId, jpeg, quad } = item
    if (
      !memberIndex.has(memberId) ||
      typeof jpeg !== 'string' ||
      !jpeg.startsWith('/9j/') ||
      !Array.isArray(quad) ||
      quad.length !== 8 ||
      !quad.every((x) => Number.isFinite(x) && x >= -0.15 && x <= 1.15)
    )
      throw Error()
    const bytes = Uint8Array.from(atob(jpeg), (ch) => ch.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }))
    try {
      if (bitmap.width > 4096 || bitmap.height > 4096) throw Error()
      result.push({ memberId, photo: await printSurface(bitmap, quad) })
    } finally {
      bitmap.close()
    }
  }
  return result
}

// Sample the four edges of the paper, including its signature. Parts outside
// the source stay paper white. Never invent missing pixels from a signature.
async function printSurface(image: ImageBitmap, q: number[]) {
  const paper = document.createElement('canvas')
  paper.width = image.width
  paper.height = image.height
  const c = paper.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0)
  const src = c.getImageData(0, 0, paper.width, paper.height).data
  const W = 504,
    H = 798
  paper.width = W
  paper.height = H
  const out = c.createImageData(W, H)
  out.data.fill(248)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  for (let j = 0; j < H; j++) {
    const v = (j + 0.5) / H
    const left = mix(q[0], q[6], v),
      right = mix(q[2], q[4], v)
    const top = mix(q[1], q[7], v),
      bottom = mix(q[3], q[5], v)
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W,
        x = mix(left, right, u) * image.width,
        y = mix(top, bottom, u) * image.height
      const p = (j * W + i) * 4
      out.data[p + 3] = 255
      if (x < 0 || y < 0 || x >= image.width - 1 || y >= image.height - 1) continue
      const l = Math.floor(x),
        r = Math.floor(y),
        t = x - l,
        f = y - r
      for (let n = 0; n < 3; n++) {
        const a = (r * image.width + l) * 4 + n,
          b = a + image.width * 4
        out.data[p + n] = mix(mix(src[a], src[a + 4], t), mix(src[b], src[b + 4], t), f)
      }
    }
  }
  c.putImageData(out, 0, 0)
  const blob = await new Promise<Blob>((resolve, reject) =>
    paper.toBlob((v) => (v ? resolve(v) : reject()), 'image/png'),
  )
  return new File([blob], 'print.png', { type: 'image/png' })
}
