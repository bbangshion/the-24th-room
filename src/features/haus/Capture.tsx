import { useState, useEffect } from 'react'
import { useHaus } from './store'
import { usePictures } from './photos'
import { asset } from '../../data/DataSyncService'
import { kstDay } from '../../app/dates'

export type Snapshot = { capture?: (canvas: HTMLCanvasElement) => void }
export function Capture({ source, gallery = false }: { source: Snapshot; gallery?: boolean }) {
  const { wall } = useHaus(),
    pictures = usePictures(gallery ? [] : wall.slots)
  const [shot, set] = useState<{ file: File; url: string }>(),
    [message, tell] = useState('')
  const personal = !gallery && wall.slots.some((s) => s.isPublic && s.imageUrl.startsWith('private:'))
  useEffect(
    () => () => {
      if (shot) URL.revokeObjectURL(shot.url)
    },
    [shot],
  )
  async function take() {
    tell('')
    const canvas = document.createElement('canvas')
    try {
      if (source.capture) source.capture(canvas)
      else if (gallery) {
        const img = new Image()
        img.src = asset('media/hero-1024.webp')
        await img.decode()
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')!.drawImage(img, 0, 0)
      } else {
        canvas.width = 960
        canvas.height = 800
        const c = canvas.getContext('2d')!
        c.fillStyle = '#69462f'
        c.fillRect(0, 0, 960, 800)
        for (const [i, s] of wall.slots.entries()) {
          if (!s.isPublic || !pictures[i]) continue
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.src = pictures[i]
          try {
            await img.decode()
          } catch {
            continue
          }
          const w = i ? 190 : 320,
            h = i ? 276 : 466,
            x = 9.6 * s.position.x - w / 2,
            y = 8 * s.position.y - h / 2
          c.fillStyle = '#faf1df'
          c.fillRect(x - 6, y - 6, w + 12, h + 22)
          c.drawImage(img, x, y, w, h)
        }
      }
      const framed = document.createElement('canvas')
      framed.width = canvas.width + 56
      framed.height = canvas.height + 108
      const ctx = framed.getContext('2d')!
      ctx.fillStyle = '#241c19'
      ctx.fillRect(0, 0, framed.width, framed.height)
      ctx.drawImage(canvas, 28, 28)
      ctx.fillStyle = '#f2cd91'
      ctx.font = 'bold ' + Math.min(26, framed.width / 26) + 'px Georgia'
      ctx.fillText(
        (gallery ? 'THE 24TH HAUS    /    GALLERY     ' : 'THE 24TH PLATFORM     /     HAUS      ') +
          kstDay(),
        28,
        framed.height - 32,
        framed.width - 56,
      )
      const blob = await new Promise<Blob>((ok, no) => framed.toBlob((b) => (b ? ok(b) : no()), 'image/png'))
      const file = new File([blob], 'HAUS-' + kstDay() + '.png', { type: 'image/png' })
      set({ file, url: URL.createObjectURL(file) })
    } catch {
      tell('이미지 접근이 제한되었어요. 2D 화면에서 다시 시도하세요.')
    }
  }
  function share(download = false) {
    if (
      !shot ||
      (personal && !window.confirm('공유 허용한 개인 사진이 포함될 수 있어요. 미리보기를 확인했나요?'))
    )
      return
    const files = [shot.file]
    if (!download && navigator.canShare?.({ files }))
      void navigator.share({ files, title: 'THE 24TH HAUS' }).catch(() => tell('공유가 취소되었어요.'))
    else {
      const a = document.createElement('a')
      a.download = shot.file.name
      a.href = shot.url
      a.click()
    }
  }
  return (
    <>
      <p>
        {gallery
          ? source.capture
            ? '지금 보이는 전시실과 방문일을 담아요.'
            : '대표 전시 사진과 방문일을 담아요.'
          : '포토월에서 공유를 허용한 사진만 담아요. ' +
            (source.capture ? '현재 시점으로 촬영합니다.' : '2D 포토월을 촬영합니다.')}
      </p>
      <button onClick={take}>사진 찍기</button>
      {shot && (
        <>
          <img alt="공유 전 미리보기" src={shot.url} style={{ maxHeight: '41dvh', margin: '10px auto' }} />
          <div className="hsRow">
            <button onClick={() => share()}>공유하기</button>
            <button onClick={() => share(true)}>PNG 저장</button>
          </div>
        </>
      )}
      <p>{message}</p>
    </>
  )
}
