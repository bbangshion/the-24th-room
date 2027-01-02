import './RoomToneControls.css'
import { wording } from '../../i18n/wording.js'
import { memberIndex } from '../../data/catalog'
import { ChevronDown, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { mixChannels, type MixChannel } from './mixState'
import { t } from '../../i18n/locale'
import { useEditorialAudio } from './EditorialAudioPlayer'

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

export default function RoomToneControls() {
  const audio = useEditorialAudio()
  const [controls,setControls] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  useSpectrum(canvas,audio.analyser,audio.playing)
  const room = memberIndex.get(audio.room)
  return <section aria-label={t('앰비언트 플레이어')}>
    <div className="editorial-audio-line" data-playing={audio.playing || undefined}>
      <span className="editorial-vinyl" aria-hidden/>
      <div className="editorial-track"><span className="mini-meta">{audio.room} ROOM TONE</span><strong>{wording(room?.room.title ?? '')}</strong></div>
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
