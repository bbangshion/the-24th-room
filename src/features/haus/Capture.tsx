import {L} from '../os/common'
import {formats,type PhotoSettings} from './camera176'
import { useState, useEffect } from 'react'
import { useHaus } from './store'
import { usePictures } from './photos'
import { asset } from '../../data/DataSyncService'
import { kstDay } from '../../app/dates'

export type Snapshot = { limit?:number; capture?: (canvas: HTMLCanvasElement,settings:PhotoSettings) => void }
export function Capture({ source, gallery = false, mine = true }: { source: Snapshot; gallery?: boolean; mine?:boolean }) {
  const { wall } = useHaus(),
    pictures = usePictures(mine && !gallery ? wall.slots : [])
  const [shot, set] = useState<{ file: File; url: string; size:string; personal:boolean }>(),
    [message, tell] = useState('')
  const [format,crop]=useState<PhotoSettings['format']>('native'),[edge,quality]=useState(0),
    [frame,border]=useState(true),[busy,wait]=useState(false)
  const personal = mine && !gallery && wall.slots.some((s) => s.isPublic && s.imageUrl.startsWith('private:'))
  useEffect(
    () => () => {
      if (shot) URL.revokeObjectURL(shot.url)
    },
    [shot],
  )
  async function take() {
    if(busy)return
    wait(true)
    tell('')
    const canvas = document.createElement('canvas')
    try {
      if (source.capture) source.capture(canvas,{format,edge})
      else if (gallery) {
        const img = new Image()
        img.src = asset('media/hero-1024.webp')
        await img.decode()
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')!.drawImage(img, 0, 0)
      } else {
        if(!mine)throw Error('Room not ready')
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
      const framed = frame?document.createElement('canvas'):canvas
      if(frame){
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
      }
      const blob = await new Promise<Blob>((ok, no) => framed.toBlob((b) => (b ? ok(b) : no()), 'image/png'))
      const file = new File([blob], 'HAUS-' + kstDay() + '.png', { type: 'image/png' })
      set({ file, url: URL.createObjectURL(file),size:framed.width+' × '+framed.height+' px',personal })
    } catch {
      tell(L('촬영할 수 없어요  화면을 확인하고 해상도를 낮춰 보세요','Check the view and try a lower resolution','画面を確認し、解像度を下げてください'))
    } finally {
      wait(false)
    }
  }
  function share(download = false) {
    if (
      !shot ||
      (shot.personal && !window.confirm('공유를 허용한 내 사진이 담길 수 있어요 미리보기를 확인했나요?'))
    )
      return
    const files = [shot.file]
    if (!download && navigator.canShare?.({ files }))
      void navigator.share({ files, title: 'THE 24TH HAUS' }).catch(() => tell('공유가 취소되었어요'))
    else {
      const a = document.createElement('a')
      a.download = shot.file.name
      a.href = shot.url
      a.click()
    }
  }
  return (
    <>
      <p>{source.capture
          ? L('화면 중앙을 기준으로 촬영해요  비공개 사진과 메뉴는 보이지 않아요','Capture the center without menus or private photos','画面の中央を撮影します  非公開の写真とメニューは写りません')
          : gallery?'대표 전시 사진을 담아요':'공유를 허용한 2D 포토월 사진을 담아요'}</p>
      <fieldset className="photo176" disabled={busy}>
        {source.capture&&<>
          <legend>{L('사진 비율','Photo format','写真比率')}</legend>
          <div className="hsRow">{formats.map(f=><button key={f} aria-pressed={format===f} onClick={()=>crop(f)}>{f==='native'?L('화면 그대로','Screen','画面と同じ'):f}</button>)}</div>
          <p>{L('사진의 긴 쪽 길이예요', 'Long edge in pixels','長辺の長さです')}</p><p>{L('기기와 화면 비율에 따라 조금 달라질 수 있어요','Long edge adjusted for this device and aspect ratio','長辺の目安 端末と比率に合わせて調整')}</p>
          <div className="hsRow">{[0,1600,2560,3840].filter(n=>n<=(source.limit||0)).map(n=><button key={n} aria-pressed={edge===n} onClick={()=>quality(n)}>{n?n+' px':L('기본','Default','標準')}</button>)}</div>
        </>}
        <div className="hsRow"><button aria-pressed={frame} onClick={()=>border(!frame)}>{L('날짜 프레임','Dated frame','日付フレーム')} {frame?'ON':'OFF'}</button>
          <button className="shoot176" onClick={take}>{busy?'…':L('사진 찍기','Take photo','撮影する')}</button></div>
      </fieldset>
      {shot && (
        <>
          <output data-pixels={shot.size}>{shot.size} PNG</output>
          <img alt="공유 전 미리보기" src={shot.url} style={{ maxWidth:'100%',display:'block',maxHeight: '35dvh', margin: '10px auto' }} />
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
