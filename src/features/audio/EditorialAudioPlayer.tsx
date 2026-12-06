import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { createAudioDirector } from '../../../museum/src/audio.js'
import { memberIndex } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { t } from '../../i18n/locale'
import './audio-player.css'

interface EditorialAudio {
  room: MemberId
  playing: boolean
  pending: boolean
  volume: number
  error: boolean
  analyser?: AnalyserNode
  toggle: () => Promise<void>
  setVolume: (volume: number) => void
}

const Audio = createContext<EditorialAudio | null>(null)

export function useEditorialAudio() {
  const audio = useContext(Audio)
  if (!audio) throw new Error('EditorialAudioProvider is missing')
  return audio
}

export function EditorialAudioProvider({ currentRoom, children }: {currentRoom?: MemberId; children: ReactNode}) {
  const [room,setRoom] = useState<MemberId>(currentRoom ?? 'S01')
  const [playing,setPlaying] = useState(false)
  const [pending,setPending] = useState(false)
  const [volume,updateVolume] = useState(.46)
  const [error,setError] = useState(false)
  const director = useRef<ReturnType<typeof createAudioDirector> | null>(null)
  const toggling = useRef(false)
  const selected = currentRoom ?? room

  useEffect(() => {
    if (currentRoom) setRoom(currentRoom)
    director.current?.setRoom((memberIndex.get(selected)?.index ?? 1) - 1)
  }, [currentRoom, selected])
  useEffect(() => () => {
    director.current?.dispose()
    director.current = null
  }, [])

  async function toggle() {
    if (toggling.current) return
    toggling.current = true
    const device = director.current ??= createAudioDirector({ visualize:true })
    device.setVolume(volume)
    device.setRoom((memberIndex.get(selected)?.index ?? 1) - 1)
    setPending(true)
    setError(false)
    try {
      const next = await device.toggle()
      if (director.current === device) setPlaying(next)
    } catch {
      if (director.current === device) {
        setError(true)
        setPlaying(false)
      }
    } finally {
      toggling.current = false
      if (director.current === device) setPending(false)
    }
  }

  function setVolume(value: number) {
    if (!Number.isFinite(value)) return
    const next = Math.min(1, Math.max(0, value))
    updateVolume(next)
    director.current?.setVolume(next)
  }

  const audio = { room:selected, playing, pending, error, volume, analyser:director.current?.analyser, toggle, setVolume }
  return <Audio.Provider value={audio}>{children}<EditorialAudioPlayer/></Audio.Provider>
}

function useSpectrum(canvas: RefObject<HTMLCanvasElement | null>, analyser: AnalyserNode | undefined, playing: boolean) {
  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const pixels = Math.min(2, window.devicePixelRatio || 1)
    element.width = 78 * pixels
    element.height = 25 * pixels
    context.scale(pixels,pixels)
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const frequencies = analyser ? new Uint8Array(analyser.frequencyBinCount) : undefined
    let frame = 0, last = 0
    function draw(levels?: Uint8Array<ArrayBuffer>) {
      context!.clearRect(0,0,78,25)
      context!.fillStyle = '#c9a789'
      for (let index = 0; index < 16; index++) {
        const amplitude = levels ? levels[Math.min(levels.length - 1,Math.round(2 + Math.pow(index, 1.48)))] / 255 : 0
        const height = 2 + Math.pow(amplitude, .8) * 22
        context!.fillRect(index * 5,25-height,2.5,height)
      }
    }
    function animate(now: number) {
      if (!analyser || !frequencies || !playing || document.hidden || preference.matches) return
      if (now - last >= 32) {
        analyser.getByteFrequencyData(frequencies)
        draw(frequencies)
        last = now
      }
      frame = requestAnimationFrame(animate)
    }
    function sync() {
      cancelAnimationFrame(frame)
      draw()
      if (analyser && playing && !document.hidden && !preference.matches) frame = requestAnimationFrame(animate)
    }
    preference.addEventListener('change',sync)
    document.addEventListener('visibilitychange',sync)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      preference.removeEventListener('change',sync)
      document.removeEventListener('visibilitychange',sync)
    }
  }, [canvas,analyser,playing])
}

export function EditorialAudioPlayer() {
  const audio = useEditorialAudio()
  const [controls,setControls] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  useSpectrum(canvas,audio.analyser,audio.playing)
  const room = memberIndex.get(audio.room)
  return <aside className="editorial-audio" aria-label={t('앰비언트 플레이어')} data-playing={audio.playing || undefined}>
    <div className="editorial-audio-line">
      <span className="editorial-vinyl" aria-hidden/>
      <div className="editorial-track"><span className="mini-meta">{audio.room} · ROOM TONE</span><strong>{room?.room.title}</strong></div>
      <canvas ref={canvas} className="editorial-spectrum" aria-hidden/>
      <button type="button" className="icon-button" aria-label={audio.playing?t('앰비언트 정지'):t('앰비언트 재생')} aria-pressed={audio.playing} disabled={audio.pending} onClick={() => void audio.toggle()}>
        {audio.playing ? <Pause size={18} aria-hidden/> : <Play size={18} aria-hidden/>}
      </button>
      <button type="button" className="icon-button" aria-expanded={controls} aria-controls="editorial-audio-controls" aria-label={t(controls?'볼륨 조절 닫기':'볼륨 조절 열기')} onClick={() => setControls(!controls)}>
        {audio.volume ? <Volume2 size={18} aria-hidden/> : <VolumeX size={18} aria-hidden/>}
      </button>
    </div>
    <div id="editorial-audio-controls" hidden={!controls}>
      <label className="field range-field"><span>{t('공간음 크기')}</span><input type="range" min={0} max={1} step={.01} value={audio.volume} onChange={event => audio.setVolume(Number(event.target.value))}/></label>
    </div>
    {audio.error && <p className="feed-note" role="status">{t('이 브라우저에서 공간음을 재생할 수 없어요')}</p>}
  </aside>
}
