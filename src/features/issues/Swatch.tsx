import { useState } from 'react'
import { media } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { fileFor } from './model'

// Sample a tiny, detached canvas once per cover, never the video player.
export function tone(image: HTMLImageElement) {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 10
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, 0, 0, 10, 10)
    const pix = ctx.getImageData(0, 0, 10, 10).data
    const sum = [0, 0, 0]
    let weight = 0
    for (let i = 0; i < pix.length; i += 4) {
      const [r, g, b] = [pix[i], pix[i + 1], pix[i + 2]]
      const w = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) / 24
      for (let n = 0; n < 3; n++) sum[n] += pix[i + n] * w
      weight += w
    }
    return (
      '#' +
      sum
        .map((v) =>
          Math.round(v / weight)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  } catch {
    return
  }
}
export default function Swatch({
  id,
  src,
  alt,
  tint,
}: {
  id: MemberId
  src?: string
  alt: string
  tint?: (v: string) => void
}) {
  const [failed, fail] = useState(false)
  return (
    <img
      alt={alt}
      loading="lazy"
      decoding="async"
      crossOrigin="anonymous"
      src={media((!failed && src) || fileFor(id))}
      referrerPolicy="no-referrer"
      onError={() => fail(true)}
      onLoad={(e) => {
        if (tint) {
          const v = tone(e.currentTarget)
          if (v) tint(v)
        }
      }}
    />
  )
}
