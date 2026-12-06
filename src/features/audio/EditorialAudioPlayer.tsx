import './mixCopy'
import { ChevronDown, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { useRoomSound } from './useRoomSound'
import { mixChannels } from './mixState'
import type { MixChannel,RoomMix } from './mixState'
import { memberIndex, watchAt } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { t } from '../../i18n/locale'
import { Select, Tabs, TextLink } from '../../components/ui'
import { instrumentals } from './instrumentals'
import type { Instrumental } from './instrumentals'
import './audio-player.css'

const playerTabs = [['inst','tripleS INST'],['room','전시 공간음']] as const
type PlayerSource = (typeof playerTabs)[number][0]
const instrumentalChoices = instrumentals.map(track => [track.id, track.title] as const)

interface EditorialAudio {
  room: MemberId
  playing: boolean
  pending: boolean
  volume: number
  error: boolean
  analyser?: AnalyserNode
  mix: RoomMix
  setMix: (channel: MixChannel, value: number) => void
  playStamp: (roomId: MemberId) => void
  panelOpen: boolean
  openPanel: (trigger: HTMLElement | null) => void
  hidePanel: () => void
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
  const [panelOpen,setPanelOpen] = useState(false)
  const [source,setSource] = useState<PlayerSource>('inst')
  const [track,setTrack] = useState<Instrumental>(instrumentals[0])
  const opener = useRef<HTMLElement | null>(null)
  const selected = currentRoom ?? room
  const sound=useRoomSound((memberIndex.get(selected)?.index ?? 1)-1)
  useEffect(()=>{if (currentRoom) setRoom(currentRoom)},[currentRoom])
  function openPanel(trigger: HTMLElement | null) {
    opener.current = trigger
    setPanelOpen(true)
  }
  function hidePanel() {
    setPanelOpen(false)
    opener.current?.focus({preventScroll:true})
    opener.current = null
  }
  const audio:EditorialAudio = { ...sound,room:selected,panelOpen,openPanel,hidePanel,
    toggle:()=>{setSource('room');return sound.toggle()},
    playStamp:roomId=>{const member=memberIndex.get(roomId);if(member)sound.playStamp(member.index-1)},
  }
  return <Audio.Provider value={audio}>{children}
    {panelOpen && <EditorialAudioPlayer source={source} changeSource={setSource} track={track} changeTrack={setTrack} stopRoomTone={sound.stop}/>}
  </Audio.Provider>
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

const channelNames:Record<MixChannel,string>={pad:'신스 패드',crackle:'LP 크래클',rain:'빗소리',reverb:'공간 리버브'}

function RoomToneControls() {
  const audio = useEditorialAudio()
  const [controls,setControls] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  useSpectrum(canvas,audio.analyser,audio.playing)
  const room = memberIndex.get(audio.room)
  return <section aria-label={t('앰비언트 플레이어')}>
    <div className="editorial-audio-line" data-playing={audio.playing || undefined}>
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
      <fieldset className="editorial-mixer"><legend>{t('공간음 믹서')}</legend>
        {mixChannels.map(channel=><label className="field range-field" key={channel}>
          <span>{t(channelNames[channel])} <output>{Math.round(audio.mix[channel]*100)}%</output></span>
          <input type="range" aria-label={t(channelNames[channel])} min={0} max={1} step={.01} value={audio.mix[channel]}
            onChange={event=>audio.setMix(channel,Number(event.target.value))}
            onKeyDown={event=>{
              if(event.key!=='Home' && event.key!=='End') return
              event.preventDefault()
              audio.setMix(channel,event.key==='Home'?0:1)
            }}/>
        </label>)}
      </fieldset>
    </div>
    {audio.error && <p className="feed-note" role="status">{t('이 브라우저에서 공간음을 재생할 수 없어요')}</p>}
  </section>
}

function InstrumentalControls({track,changeTrack,stopRoomTone}: {
  track:Instrumental; changeTrack:(track:Instrumental)=>void; stopRoomTone:()=>void
}) {
  const [loaded,setLoaded] = useState(false)
  useEffect(() => {
    if (!loaded) return
    function stopWhenHidden() {
      if (document.hidden) setLoaded(false)
    }
    document.addEventListener('visibilitychange',stopWhenHidden)
    return () => document.removeEventListener('visibilitychange',stopWhenHidden)
  },[loaded])

  function selectTrack(id: string) {
    const next = instrumentals.find(item => item.id === id)
    if (!next || next === track) return
    setLoaded(false)
    changeTrack(next)
  }

  return <section className="editorial-instrumentals" aria-label="tripleS INST">
    <Select label={t('INST 곡 선택')} value={track.id} onChange={selectTrack} choices={instrumentalChoices}/>
    <span className="mini-meta">4study4work4inst Vol.{track.volume}</span>
    {loaded && <iframe className="editorial-inst-embed" title={`tripleS · ${track.title} (Instrumental)`}
      src={`https://www.youtube-nocookie.com/embed/${track.id}?autoplay=1&playsinline=1`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
    <div className="editorial-instrumental-actions">
      <button type="button" className="button outline" onClick={() => {
        if (!loaded) stopRoomTone()
        setLoaded(!loaded)
      }}>{loaded ? <Pause size={16} aria-hidden/> : <Play size={16} aria-hidden/>}{t(loaded?'INST 정지':'INST 재생')}</button>
      <TextLink href={watchAt(track.id)} external>{t('YouTube에서 듣기')}</TextLink>
    </div>
    {loaded && <p className="editorial-inst-note">{t('패널을 숨기면 INST 재생이 멈춰요')}</p>}
  </section>
}

function EditorialAudioPlayer({source,changeSource,track,changeTrack,stopRoomTone}: {
  source:PlayerSource; changeSource:(source:PlayerSource)=>void; track:Instrumental
  changeTrack:(track:Instrumental)=>void; stopRoomTone:()=>void
}) {
  const audio = useEditorialAudio()
  const hide = useRef<HTMLButtonElement>(null)
  useEffect(() => { hide.current?.focus({preventScroll:true}) },[])

  return <aside id="editorial-audio-player" className="editorial-audio" aria-label={t('음악 플레이어')}
    onKeyDown={event => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      audio.hidePanel()
    }}>
    <header className="editorial-audio-header">
      <h2>{t('음악 플레이어')}</h2>
      <button ref={hide} type="button" className="button outline" onClick={audio.hidePanel}>
        <ChevronDown size={16} aria-hidden/>{t('플레이어 숨기기')}
      </button>
    </header>
    <Tabs label={t('오디오 소스')} value={source} choices={playerTabs} onChange={changeSource}/>
    {source==='inst' ? <InstrumentalControls track={track} changeTrack={changeTrack} stopRoomTone={stopRoomTone}/> : <RoomToneControls/>}
  </aside>
}
