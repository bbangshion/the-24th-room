import {useMeter} from '../issues/meter18'
import { useEffect, useRef, useState } from 'react'
import { kstDay } from '../../app/dates'
import { youtube } from '../vault/Player'
import { update, userId } from './store'
import type { Sight } from './moments'
import { seats } from './arenaSeats'
import catalog from './andless.json'

// Snapshot of THE IDOL × Nikon's four public lists. Store each ID once but keep the
// original order in each list, including vertical angles and pre-show clips.
export const programs = catalog.lists
export const clip = (id: string) => catalog.videos[id as keyof typeof catalog.videos]
export const listUrl = (n: number) => 'https://www.youtube.com/playlist?list=' + programs[n].id
import { forward, type Queue } from './concertQueue'
export { forward }
type Player = {
  getCurrentTime: () => number
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  setVolume: (n: number) => void
  getVolume: () => number
  destroy: () => void
}
type API = {
  Player: new (
    iframe: HTMLIFrameElement,
    props: {
      events: {
        onReady: () => void
        onStateChange: (e: { data: number }) => void
        onError: (e: { data: number }) => void
        onAutoplayBlocked: () => void
      }
    },
  ) => Player
}

export function useConcert(seat: number, menuOpen: boolean, view: () => Sight) {
  const [q, select] = useState<Queue | null>(null)
  const [playing, setPlaying] = useState(false),
    [muted, setMute] = useState(false)
  useMeter('video',playing&&!!q)
  const [volume, changeVolume] = useState(75)
  const [message, banner] = useState(''),
    [unavailable, fail] = useState('')
  const [seenQueue, firstFrame] = useState<Queue | null>(null)
  const [ready, mark] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const api = useRef<Player | null>(null)
  const prefs = useRef({ volume, muted, seat, view, queue: q })
  prefs.current = { volume, muted, seat, view, queue: q }
  const id = q ? programs[q.list].ids[q.at] : ''
  const program = q ? programs[q.list] : null
  function start(
    list: number,
    at: number,
    start = 0,
    all = false,
    exact = false,
    checks = false,
    unique = false,
  ) {
    if (!programs[list]?.ids[at]) return
    select({
      list,
      at,
      start,
      exact,
      checks,
      seen: unique ? [] : undefined,
      left: all ? programs.length : 1,
      retries: 0,
    })
    banner('')
    fail('')
  }
  function next() {
    if (q) select(forward(q))
  }
  function prev() {
    if(!q)return
    const {list,at}=q.origin??q
    if(at>0)select({...q,origin:undefined,list,exact:false,at:at-1,start:0,retries:0})
  }
  function switchCamera(list:number,at:number,start:number){
    if(!q||!programs[list]?.ids[at]||programs[list].day!==program?.day)return
    const origin=q.origin??{list:q.list,at:q.at}
    select({...q,list,at,start,origin:origin.list===list&&origin.at===at?undefined:origin,exact:true,retries:0})
    banner('')
    fail('')
  }
  function stop() {
    select(null)
    banner('')
    fail('')
  }
  function retry() {
    if (!q) return
    const resume = api.current?.getCurrentTime?.()
    select({ ...q, start: resume || q.start, retries: 0 })
    banner('')
    fail('')
  }
  function sound(on: boolean) {
    if (on) {
      api.current?.unMute()
      if (!volume) {
        api.current?.setVolume(60)
        changeVolume(60)
      }
    } else api.current?.mute()
    setMute(!on)
    banner((t) => (t.includes('음소거') ? '' : t))
  }
  function adjust(n: number) {
    api.current?.setVolume(n)
    if (n > 0) api.current?.unMute()
    setMute(!n)
    changeVolume(n)
  }
  function toggle() {
    if (!api.current) return
    if (playing) api.current.pauseVideo()
    else api.current.playVideo()
  }
  async function full() {
    const el = frame.current
    if (!el) return
    try {
      if (document.fullscreenElement === el) await document.exitFullscreen()
      else await el.requestFullscreen()
    } catch {
      banner('플레이어 안의 전체화면 버튼을 눌러 주세요')
    }
  }

  // Sheets replace the viewing area. Don't play a hidden iframe or restart a
  // viewer-paused video. A newly selected clip owns its own onReady callback.
  const menu = useRef(menuOpen),
    resumeAfter = useRef<Queue | null>(null)
  menu.current = menuOpen
  useEffect(() => {
    if (menuOpen && q && playing && api.current) {
      resumeAfter.current = q
      api.current.pauseVideo()
    }
    if (!menuOpen && resumeAfter.current) {
      if (resumeAfter.current === q) api.current?.playVideo()
      resumeAfter.current = null
    }
  }, [menuOpen, playing, q])
  useEffect(() => {
    mark(false)
    setPlaying(false)
    const host = frame.current
    if (!q || !program || !host) return
    const iframe = document.createElement('iframe')
    const src = new URL('https://www.youtube-nocookie.com/embed/' + id)
    src.search = new URLSearchParams({
      enablejsapi: '1',
      playsinline: '1',
      autoplay: '1',
      controls: '1',
      origin: location.origin,
      start: String(Math.max(0, Math.floor(q.start || 0))),
    }).toString()
    iframe.title = 'Day ' + program.day + ' ' + clip(id).title
    iframe.referrerPolicy = 'strict-origin-when-cross-origin'
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    iframe.src = src.href
    host.replaceChildren(iframe)
    let current = true,
      ended = false,
      seen = false,
      fallback = false,
      player: Player | undefined,
      timer = 0,
      reported = false
    let checkpoint = -1
    const viewpoint = () => (prefs.current.queue === q ? prefs.current : lastView)
    let lastView = prefs.current
    const alive = () => current && !ended
    function remember(force = false) {
      if (!alive() || !seen || !player || reported) return
      const seconds = Math.floor(player.getCurrentTime?.())
      if (!Number.isFinite(seconds) || seconds < 0 || (!seconds && q!.start > 0)) return
      if (!force && checkpoint === seconds) return
      checkpoint = seconds
      lastView = viewpoint()
      const snapshot = {
        video: id,
        seconds,
        seat: seats[lastView.seat].name,
        when: Date.now(),
        sight: lastView.view(),
      }
      update((s) => ({ concerts: { ...s.concerts, [program!.id]: snapshot } }))
      const n = player.getVolume?.()
      if (Number.isFinite(n)) changeVolume(n)
      setMute(!!player.isMuted?.() || !n)
    }
    function finish() {
      if (!alive() || !seen || reported) return
      ended = true
      const next = forward(q!)
      const last = !next || next.list !== (q!.origin??q!).list
      const title = 'ANDLESS SEOUL DAY ' + program!.day + ' WAV Arena'
      const place = '장충체육관 ' + seats[prefs.current.seat].text + ' 팬메이드'
      update((s) => {
        const concerts = { ...s.concerts }
        if(q!.origin)delete concerts[program!.id]
        if (last) delete concerts[programs[(q!.origin??q!).list].id]
        if (next)
          concerts[programs[next.list].id] = {
            video: programs[next.list].ids[next.at],
            when: Date.now(),
            seconds: 0,
            seat: seats[prefs.current.seat].name,
          }
        if (!last || s.tickets.some((t) => t.title === title)) return { concerts }
        return { concerts, tickets: [{ userId, title, place, date: kstDay() }, ...s.tickets] }
      })
      if (last) banner('Day ' + program!.day + ' 마지막 무대까지 다 봤어요 티켓은 내 방에 남아 있어요')
      select(next)
    }
    const hidden = () => {
      if (document.hidden) remember(true)
    }
    const save = () => remember(true)
    const interval = window.setInterval(() => remember(), 5000)
    const timeout = window.setTimeout(() => {
      if (alive() && !api.current) fail('YouTube 연결이 지연돼요 네트워크나 브라우저 설정을 확인해 주세요')
    }, 18000)
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', hidden)
    void youtube()
      .then((raw) => {
        if (!alive()) return
        const YT = raw as unknown as API
        player = new YT.Player(iframe, {
          events: {
            onReady() {
              if (!alive() || !player || reported) return
              clearTimeout(timeout)
              fail('')
              api.current = player
              player.setVolume(prefs.current.volume)
              if (prefs.current.muted) player.mute()
              mark(true)
              if (menu.current) resumeAfter.current = q
              else player.playVideo()
            },
            onAutoplayBlocked() {
              if (!alive() || !player) return
              if (fallback) {
                banner('자동 재생이 멈췄어요')
                return
              }
              fallback = true
              player.mute()
              setMute(true)
              player.playVideo()
              banner('자동 재생 제한으로 소리를 껐어요 원할 때 다시 켜주세요')
            },
            onStateChange(e) {
              if (!alive() || reported) return
              setPlaying(e.data === 1)
              if (e.data === 1) {
                firstFrame(q)
                seen = true
                remember(true)
                setMute(!!player?.isMuted?.() || !prefs.current.volume)
                banner((v) => (v.includes('자동 재생이 멈췄어요') ? '' : v))
              }
              if (e.data === 2) remember(true)
              if (e.data === 0) finish()
            },
            onError({ data }) {
              if (!alive() || reported) return
              remember(true)
              reported = true
              clearTimeout(timeout)
              mark(false)
              setPlaying(false)
              const following = forward(q)
              if ([2, 100, 101, 150].includes(data)) {
                const why = data === 100 ? '비공개 또는 삭제' : data === 2 ? '잘못된 주소' : '외부 재생 제한'
                const text = clip(id).title + ' ' + why
                if (q.exact) fail(text + ' 기록은 남겨뒀으니 다른 무대를 골라도 돼요')
                else if (following) {
                  fail(text + ' 다음 무대로 넘어가요')
                  timer = window.setTimeout(() => {
                    if (current) {
                      banner(text + ' 건너뜀')
                      fail('')
                      select(following)
                    }
                  }, 2900)
                } else fail(text + ' 더 이상 재생할 영상이 없어요')
              } else if (data !== 153 && !q.retries) {
                fail('재생이 끊겨 잠시 후 다시 연결할게요')
                timer = window.setTimeout(() => {
                  if (current) {
                    fail('')
                    select({ ...q, start: Math.max(0, checkpoint) || q.start, retries: 1 })
                  }
                }, 2200)
              } else
                fail(
                  data === 153
                    ? '브라우저가 출처 정보를 보내지 않았어요 외부 브라우저에서 열어 주세요'
                    : '재생할 수 없어요 연결 상태를 확인해 주세요',
                )
            },
          },
        })
      })
      .catch(() => {
        if (alive()) fail('YouTube에 연결하지 못했어요 원본에서 보거나 다시 시도해 주세요')
      })
    return () => {
      remember(true)
      current = false
      clearInterval(interval)
      clearTimeout(timer)
      clearTimeout(timeout)
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', hidden)
      api.current = null
      try {
        player?.destroy()
      } finally {
        host.replaceChildren()
      }
    }
  }, [id, q, program])
  return {
    q,
    frame,
    ready,
    capture: () =>
      q && q === seenQueue && ready && !unavailable ? api.current?.getCurrentTime?.() : undefined,
    canCapture: !!q && q === seenQueue && ready && !unavailable,
    program,
    id,
    playing,
    blocked: message === '자동 재생이 멈췄어요',
    muted,
    volume,
    message,
    unavailable,
    start,
    next,
    prev,
    toggle,
    stop,
    sound,
    adjust,
    retry,
    full,
    switchCamera,
    seconds: () => api.current?.getCurrentTime?.() || 0,
    dismiss: () => banner(''),
  }
}
