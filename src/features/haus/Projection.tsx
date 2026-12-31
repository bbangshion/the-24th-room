import {useMeter} from '../issues/meter18'
import { wording } from '../../i18n/wording.js'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { youtube } from '../vault/Player'
import { watchAt } from '../../data/catalog'
import type { Film } from './cinemaLibrary'

type Projector = {
  getCurrentTime?: () => number
  getDuration?: () => number
  destroy: () => void
  playVideo?: () => void
}
export function Projection({
  noticeArea,
  film,
  start,
  record,
  end,
}: {
  noticeArea: RefObject<HTMLDivElement | null>
  film: Film
  start: number
  record: (sec: number) => void
  end: () => void
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [watching,watch]=useState(false)
  useMeter('video',watching)
  const [failed, error] = useState(false)
  const callbacks = useRef({ record, end })
  callbacks.current = { record, end }
  const [offset] = useState(() => Math.max(0, Math.floor(start)))
  const [retry, restart] = useState(0)
  useEffect(() => {
    watch(false)
    let disposed = false,
      ended = false,
      ready = false,
      player: Projector | undefined
    function save() {
      if (!player || disposed || !ready || ended) return
      try {
        const at = player.getCurrentTime?.() || 0
        const total = player.getDuration?.() || 0
        if (at >= 2 && at < 86400) callbacks.current.record(total > 0 && total - at < 3 ? 0 : Math.floor(at))
      } catch {
        /* A blocked embed may be removed before the page unload event. */
      }
    }
    const fail = () => {
      if (!disposed){watch(false);error(true)}
    }
    const slow = setTimeout(() => {
      if (!ready) fail()
    }, 13500)
    void youtube()
      .then((Y) => {
        if (disposed || !frame.current) return
        player = new Y.Player(frame.current, {
          events: {
            onReady() {
              if (disposed) return
              clearTimeout(slow)
              ready = true
              error(false)
              try {
                player?.playVideo?.()
              } catch {
                /* Native play remains available. */
              }
            },
            onStateChange({ data }) {
              if (disposed) return
              watch(data===1)
              if (data === 1) {
                ready = true
                ended = false
                error(false)
              }
              if (data === 2) save()
              if (data === 0 && !ended) {
                ended = true
                callbacks.current.record(0)
                callbacks.current.end()
              }
            },
            onError: fail,
          },
        })
      })
      .catch(fail)
    const poll = setInterval(save, 8000)
    addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', save)
    return () => {
      save()
      disposed = true
      clearInterval(poll)
      clearTimeout(slow)
      removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', save)
      try {
        player?.destroy()
      } catch {
        /* Already detached. */
      }
    }
  }, [film.id, retry])
  return (
    <>
      <iframe
        key={retry}
        ref={frame}
        title={wording(film.title)}
        src={
          'https://www.youtube-nocookie.com/embed/' +
          film.id +
          '?playsinline=1&enablejsapi=1&autoplay=1&start=' +
          offset +
          '&origin=' +
          encodeURIComponent(location.origin)
        }
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {failed &&
        noticeArea.current &&
        createPortal(
          <div className="hcFail" role="status">
            재생을 확인할 수 없어요
            <button
              onClick={() => {
                error(false)
                restart((x) => x + 1)
              }}
            >
              재시도
            </button>
            <a href={watchAt(film.id)} target="_blank" rel="noreferrer">
              YouTube에서 보기
            </a>
          </div>,
          noticeArea.current,
        )}
    </>
  )
}
