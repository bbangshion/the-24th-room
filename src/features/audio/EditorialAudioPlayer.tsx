import './mixCopy'
import { lazy,Suspense,createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useRoomSound } from './useRoomSound'
import type { MixChannel,RoomMix } from './mixState'
import { memberIndex } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { t } from '../../i18n/locale'
import { Tabs } from '../../components/ui'
import { instrumentals } from './instrumentals'
import type { Instrumental } from './instrumentals'
import './audio-player.css'

const playerTabs = [['inst','tripleS INST'],['room','전시 공간음']] as const
type PlayerSource = (typeof playerTabs)[number][0]
const RoomToneControls=lazy(()=>import('./RoomToneControls'))
const InstrumentalControls=lazy(()=>import('./InstDeck'))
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
  useEffect(()=>{
    const quiet=()=>{sound.stop();setPanelOpen(false)}
    window.addEventListener('haus:audio',quiet)
    return ()=>window.removeEventListener('haus:audio',quiet)
  },[sound.stop])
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
        {t('플레이어 숨기기')}
      </button>
    </header>
    <Tabs label={t('오디오 소스')} value={source} choices={playerTabs} onChange={changeSource}/>
    {source==='inst' ? <Suspense fallback={<progress/>}><InstrumentalControls track={track} changeTrack={changeTrack} stopRoomTone={stopRoomTone}/></Suspense> : <Suspense fallback={<progress/>}><RoomToneControls/></Suspense>}
  </aside>
}
