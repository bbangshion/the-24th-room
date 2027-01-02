import {useMarks} from '../blog/frame187'
import {SourceArea183} from '../../components/Sources183'
import {Tour176} from './Tour176'
import {CoffeeBar} from './Daily176'
import {records as records176} from './collection'
import type {Companion} from './podong176'
import {PodongPanel} from './PodongPanel'
import {H} from './copy173'
import './haus176.css'
import './desktopActions.css'
import {nameFor} from '../../i18n/records'
import {deviceHints,releaseAfter,readRate,type Rate} from './power173'
import type {RoomView} from './scene'
import { wording } from '../../i18n/wording.js'
const quickActions = new Set(['cinema', 'entry', 'kitchen', 'balcony', 'lift', 'rest', 'brew', 'fridge'])
import { Bookmark, ExhibitionGuide, Pocket, exhibitsIndex } from './ExhibitionGuide'
import { lazy, Suspense } from 'react'
import { useWeather } from './weather'
import { CreatorPhone, SeoulView } from './WindowSeat'
import { Journal } from './Journal'
import { editions } from './folio'
import { isAudible, soundPreference, sound, stopSound, unlock } from './foley'
import type { SceneData, Engine } from './scene'
import { Gallery } from './Gallery'
import { asset } from '../../data/DataSyncService'
import { Suite, suites, type MemberTheme } from './MemberSuite'
import { useHunt, Book, Hunt, Token } from './Social'
import { Capture, type Snapshot } from './Capture'
import { delivery, enqueue } from './rewards'
import { L,useLocal,read } from '../os/common'
import { useBindings,useDeskNumber } from './press'
import { issueMember,issueWeek } from '../issues/model'
import { useCabinet } from '../issues/cabinet164'
import { useWav } from '../../app/wavState'
import type { MemberId } from '../../data/model'
const MonthlyHaus=lazy(()=>import('./MonthlyHaus'))
const BookRoom = lazy(() => import('./BookRoom'))
import { Parcel } from './Parcel'
import { Stick, Controls, configure } from './Stick'
import { TV, ambient } from './TV'
import { publish } from './entryState'
import { userId } from './store'
import { RoomPanel, type Tune } from './Room'
import {useSelection17} from './Selection17'
import { useExhibits } from './Exhibits'
import { useHaus, update } from './store'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import type { IntranetRoute } from '../../app/routes'
import { members } from '../../data/catalog'
import { useEntry } from './entryState'
import { Lift, MagnetBoard } from './HomeControls'
import { magnets, plan, primary, spaces, type Room } from './plan'
import './haus.css'
import {isAnnex} from './annex17'
import {usePlayer18,validPick,title18,studio18,type Pick18} from './disc18'
import {useMeter} from '../issues/meter18'
import './vinyl18.css'
const originalRooms={vinyl:'lounge',atelier:'mine',roof:'balcony',private:'lounge',storage:'gallery'} as const
const originalPanels={vinyl:'deck18',atelier:'prints18',roof:'seoul',private:'cinema',storage:'collection18'} as const
import type {Level17} from './quality'
import './annex.css'
const Year18=lazy(()=>import('../issues/Year18'))
const AnnexPanel=lazy(()=>import('./AnnexPanel'))
import Moments from './Moments'
import {pendingMemory} from '../issues/revisit'
import { suggest, type Moment } from './moments'
import { safeDesign } from './furnishing'
import type { Preview } from './DesignRoom'
import { beside, wingOf, wingSpots, noOf } from './museum'
const Museum = lazy(() => import('./Museum'))
const Goods = lazy(() => import('./Goods'))
const DesignRoom = lazy(() => import('./DesignRoom'))
import { Graduation, GradPrint } from './Graduation'
import type { Admission } from './Cinema'
import './residence78.css'

const Cinema = lazy(() => import('./Cinema'))
const Arena = lazy(() => import('./Arena'))
const Readings = lazy(() => import('./Readings'))
const wideActions = () => window.matchMedia('(min-width: 1024px)').matches
// Keep the same controls, order and handlers in both views. Only collapse the long tail on desktop.
const pinnedSpots = new Set(['cinema', 'entry', 'lift', 'delivery', 'tv', 'brew', 'fridge', 'lounge', 'kitchen', 'balcony', 'albums', 'portraits', 'schedule', 'works', 'portrait', 'rest', 'seoul', 'stick'])

export default function Haus({ route, exit }: { route: IntranetRoute; exit: () => void }) {
  const e = useEntry(),
    q = route.query
  const legacy=route.detail&&isAnnex(route.detail)?route.detail:undefined
  const [room, setRoom] = useState<Room>(
    q.get('panel') === 'tv' ? 'lounge' : legacy?originalRooms[legacy]:route.detail && Object.hasOwn(spaces, route.detail) ? (route.detail as Room) : 'lobby',
  )
  const [wingId, setWing] = useState(() => wingOf(q.get('wing'))?.id)
  const wing = room === 'gallery' ? wingOf(wingId) : undefined
  const [panel, show] = useState(
    route.detail === 'cinema' || (q.get('panel') === 'tv' && q.get('ch') === '3')
      ? 'cinema' : legacy&&(legacy!=='vinyl'||q.get('panel')==='curate17')?originalPanels[legacy]:q.get('panel')==='annex17'?'deck18':q.get('panel') || '',
  )
  const [goodsTab, changeGoods] = useState(0)
  const printView = panel === 'press' || panel === 'post' || panel === 'shelf'
  const bindings = useBindings(e.today)
  const cabinet=useCabinet(),month=e.today.slice(0,7)
  const favorite=useWav().favorites[0]
  const recent=Object.keys(cabinet).filter(k=>k.startsWith(month)&&cabinet[k].opened).sort((a,b)=>cabinet[b].touched-cabinet[a].touched)[0]
  const recipient=recent?recent.slice(8) as MemberId:favorite||issueMember(issueWeek(e.today))
  const [monthly,selectCopy]=useState('')
  const mailView=panel==='monthly',readView=panel==='monthly-read'&&!!monthly
  const postTitle=L('월간 화보','Monthly issue','月刊写真集')
  const newMonth=recent?postTitle:L('월간 화보 도착','New monthly issue','月刊号が届きました')
  const spines=Object.keys(cabinet).filter(k=>cabinet[k].bound).sort().slice(-12)
  const postal={recipient,spines,received:!!recent}
  function readCopy(key:string){
    selectCopy(key);go('lounge');show('monthly-read')
  }
  const deskNo=useDeskNumber(e.today)
  const resumeDesk=room==='lounge'&&deskNo!==issueWeek(e.today)
  const mail = bindings & (1 << 24) ? L('이번 호 다시 읽기','Reopen issue','今週号を読む') : L('이번 주 매거진','Weekly magazine','今週の雑誌')
  const editing = panel === 'design' || panel === 'goods'
  const inCinema = panel === 'cinema'
  const [admission, admit] = useState<Admission>(() => ({
    video: q.get('video') || undefined,
    member: q.get('member') || undefined,
    series: legacy==='private'?'saved':q.get('series') || (q.get('ch') === '3' ? 'signal' : undefined),
  }))
  const cinemaCancel = useRef<null | (() => boolean)>(null)
  const inArena = panel === 'arena'
  const visitSpace = inArena ? 'arena' : inCinema ? 'cinema' : room
  useEffect(()=>{
    const id=window.setTimeout(()=>{void import('../issues/personalLog').then(m=>m.remember('rooms',visitSpace)).catch(()=>{})},800)
    return ()=>window.clearTimeout(id)
  },[visitSpace])
  const arenaCancel = useRef<null | (() => boolean)>(null)
  const previousRoom = useRef<Room[]>([])
  const priorPanel = useRef('')
  const lastFocus = useRef<HTMLElement | null>(null)
  const home = useHaus()
  const quick = suggest(home)
  const [target, returnTo] = useState<Moment | undefined>(() =>
    inArena && q.get('revisit') === '1' ? pendingMemory() : inArena && q.get('return') === '1' ? quick?.m : undefined,
  )
  const snapshot = useRef<Snapshot>({})
  const hunt = useHunt(e.today)
  const [tune, setTune] = useState<Tune>({
    ch: q.has('ch') && q.get('ch') !== '3' ? Math.max(0, Math.min(4, Math.trunc(Number(q.get('ch')) || 0))) : 1,
    video:
      q.get('video') ||
      (q.has('ch')
        ? undefined
        : Object.values(home.history)
            .filter((h) => h.channelId === 1)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.videoId),
  })
  const playback = useRef({ playing: false, time: 0, id: '' })
  const [resting, sit] = useState(false)
  const [beans,chooseBeans]=useLocal('beans176',0)
  const blend=[0,1,2].includes(beans)?beans:0
  const [vinyl,selectVinyl]=useLocal('record176',records176.at(-1)!.id)
  const [chosen,choose]=useState<Pick18>(()=>validPick(q.get('album')??vinyl,q.get('track')))
  const player=usePlayer18(inArena||inCinema||panel==='tv')
  useMeter('haus',true)
  useEffect(()=>{if(panel==='deck18')player.load(true)},[panel])
  function pickTrack(p:Pick18){
    choose(p)
    if(p.album!==vinyl)selectVinyl(p.album)
  }
  useEffect(()=>{
    if(player.song&&player.song.album!==studio18.album)pickTrack(player.song)
  },[player.song])
  const displayVinyl=useRef(vinyl)
  if(panel!=='deck18')displayVinyl.current=vinyl
  const [coffee, brew] = useState<'empty' | 'running' | 'ready'>('empty')
  useEffect(() => {
    if (coffee !== 'running') return
    const id = window.setTimeout(() => {
      brew('ready')
      sound('switch')
    }, [2450,3270,3640][blend])
    return () => clearTimeout(id)
  }, [coffee,blend])
  const [debug, setDebug] = useState(false)
  const [powered, setPowered] = useState(true)
  const [spill,setSpill]=useState('')
  const [audio, setAudio] = useState(isAudible)
  const weather = useWeather(audio, panel, room)
  const effects = useRef({
    debug: false,
    resting: false,
    blocked: false,
    tv: false,
    reading: false,
    tvRemote:true,
    tvZoom:false,
    ambient: ambient[0],
    concert: false,
    held: false,
    stickColor: '#fff',
  })
  effects.current.resting = resting
  effects.current.debug = debug
  effects.current.blocked = !!panel
  effects.current.concert = home.stick.concert && home.stick.held
  effects.current.held = home.stick.held
  effects.current.stickColor = members.find((m) => m.id === home.stick.colorMemberId)?.color ?? '#fff'
  effects.current.tv = panel === 'tv'
  effects.current.reading = readView&&room==='lounge'
  effects.current.ambient = powered && panel==='tv' ? (spill||ambient[tune.ch]) : '#211b13'
  useEffect(() => {
    if (panel === 'tv' && home.channel !== tune.ch) update(() => ({ channel: tune.ch }))
  }, [panel, tune.ch, home.channel])
  useEffect(
    () =>
      publish({
        userId,
        pendingDeliveryCount: home.deliveries.filter((x) => x.status === 'pending').length,
        signalHuntProgress: hunt.progress,
        day: e.today,
        currentTvChannelId: home.channel,
        rotationMemberId: e.rotation.id,
        lastVisitedAt: home.visited,
        again: quick?.label,
      }),
    [home, e.today, e.rotation, hunt.progress],
  )
  function screenHall(pick: Admission = {}) {
    sit(false)
    priorPanel.current = panel === 'tv' ? '' : panel
    lastFocus.current = document.activeElement as HTMLElement | null
    admit(pick)
    sound('door')
    show('cinema')
  }
  function play(t: Tune) {
    if (t.ch === 3 && wing?.id !== 'stage') {
      screenHall({video: t.video?.match(/(?:v=|\/|^)([\w-]{11})(?:[?&]|$)/)?.[1], series: 'signal'})
      return
    }
    setTune(t)
    go('lounge')
    show('tv')
  }
  const [blogFrame]=useMarks('frame')
  const framed=room==='mine'&&!blogFrame&&!!read('frame18','')
  const selection17=useSelection17(room,panel==='prints18'||panel==='deck18')
  const regular = useExhibits(
    members.find((x) => x.id === q.get('member')) ?? e.rotation,
    room === 'mine',
    room === 'gallery',
  )
  const exhibits=room==='mine'&&blogFrame?{...regular,rotation:blogFrame.url}:regular
  const [sample, preview] = useState<Preview>()
  const trial = panel === 'design' && room === 'mine' ? sample : undefined
  const decor = trial?.design ?? safeDesign(home.decor)
  useEffect(() => {
    if (panel !== 'design') preview(undefined)
  }, [panel])
  const selectedMagnets = magnets(home.magnets)
  const [bear,placeBear]=useState(()=>{try{return localStorage.getItem('haus.bear17')!=='off'}catch{return true}})
  const [podong,command]=useState<Companion>(()=>{
    try{
      const state=localStorage.getItem('haus.podong176')
      if(bear&&(state==='sleep'||state==='follow'||state==='stay'))return state
    }catch{}
    return 'bed'
  })
  const [parked,park]=useLocal('podongRoom176','')
  const [pat,pet]=useState(0),[showPat,petNote]=useState(false),[lookAtBear,look]=useState(0)
  const walking=bear&&(podong==='follow'||podong==='stay')
  function care(v:Companion|'away'|'pet'|'look'){
    const next=v==='pet'||v==='look'?walking?podong:'follow':v==='away'?'bed':v
    placeBear(v!=='away')
    if(next==='stay')park(here)
    command(next)
    if(v==='pet'){pet(x=>x+1);petNote(true);sound('rustle')}
    if(v==='follow'||v==='pet'||v==='look'){sit(false);look(x=>x+1)}
    if((v==='sleep'||v==='bed')&&room!=='mine')go('mine')
    show('')
    try{localStorage.setItem('haus.podong176',next)}catch{}
  }
  const [map17,toggleMap]=useState(()=>{try{return localStorage.getItem('haus.map17')==='on'}catch{return false}})
  const [fullList,toggleList]=useState(false)
  const [lookError,refused]=useState(false)
  const [posterEdit,posterTab]=useState(false)
  useEffect(()=>{try{localStorage.setItem('haus.bear17',bear?'on':'off');localStorage.setItem('haus.map17',map17?'on':'off')}catch{}},[bear,map17])
  const art =
    room === 'mine'
      ? JSON.stringify([framed,selection17,exhibits, decor, trial?.view,bindings & 0xffffff,spines,bear,walking,podong==='sleep'])
      : room === 'gallery'
        ? JSON.stringify([
            home.display,
            exhibits.showcase,
            exhibits.portraits,
            wing?.id === 'wav' ? exhibits.curators : null,
          ])
        : room === 'hall'
          ? JSON.stringify(exhibits.portraits)
          : room === 'kitchen'
            ? JSON.stringify([coffee,blend,selectedMagnets])
            : room === 'entry'
              ? String(exhibits.waiting) + '-' + String(bindings >>> 24)+String(!!recent)
              : room==='lounge'?JSON.stringify([deskNo,recipient,displayVinyl.current,selection17]):''
  useEffect(
    () =>
      update((d) => ({
        visited: new Date().toISOString(),
        deliveries: d.deliveries.length ? d.deliveries : enqueue(d, [delivery('pack', 'welcome-v1')]),
      })),
    [],
  )
  const [hint, showHint] = useState(true)
  const [closeTo, near] = useState('')
  const [mode, status] = useState<'loading' | '2d' | '3d'>('loading')
  const [lamp,setLamp]=useState(()=>{
    try{
      const {power,kelvin}=JSON.parse(localStorage.getItem('haus.v15.lamps')||'{}')
      if(Number.isInteger(power)&&power>=15&&power<=135&&Number.isInteger(kelvin)&&kelvin>=2600&&kelvin<=5400)return {power:power as number,kelvin:kelvin as number}
    }catch{}
    return {power:100,kelvin:3500}
  })
  useEffect(()=>{try{localStorage.setItem('haus.v15.lamps',JSON.stringify(lamp))}catch{}},[lamp])
  const [high, quality] = useState(()=>{try{return localStorage.getItem('haus.v8.detail')!=='eco'}catch{return true}})
  const [level,setLevel]=useState<Level17>(()=>{
    try{
      const value=localStorage.getItem('haus.level17')
      if(high&&(value==='balanced'||value==='ultra'))return value
    }catch{}
    return high?'sharp':'eco'
  })
  function adjust(level:Level17){
   quality(level!=='eco');setLevel(level);setFlat(false)
   try{localStorage.setItem('haus.level17',level)}catch{}
  }
  const [mood,setMood]=useState<0|1|2>(()=>{try{const m=localStorage.getItem('haus.v8.lighting');return m==='1'?1:m==='2'?2:0}catch{return 0}})
  useEffect(()=>{try{
    localStorage.setItem('haus.v8.detail',high?'sharp':'eco')
    localStorage.setItem('haus.v8.lighting',String(mood))
  }catch{/* Settings stay in memory when storage is disabled. */}},[mood,high])
  const [rate,setRate]=useState<Rate>(readRate)
  function pickRate(n:Rate){
    setRate(n)
    try{localStorage.setItem('haus.rate173',String(n))}catch{}
  }
  const [flat, setFlat] = useState(false)
  const ref = useRef<HTMLDialogElement>(null),
    host = useRef<HTMLDivElement>(null)
  const [theme, visit] = useState<MemberTheme | undefined>(() =>
    room === 'hall' ? suites.get(q.get('member') || '') : undefined,
  )
  const here=theme?.memberId??(wing?'wing-'+wing.id:room)
  const waitingElsewhere=podong==='stay'&&!!parked&&parked!==here
  const [stamps,saveStamps]=useLocal<string[]>('tour176',[])
  const seen=Array.from(new Set(Array.isArray(stamps)?stamps.filter(id=>suites.has(id)):[]))
  useEffect(()=>{
    if(theme&&!seen.includes(theme.memberId))saveStamps([...seen,theme.memberId])
  },[theme,stamps])
  const [face, setFace] = useState<SceneData['face']>(() => {
    const side = q.get('wall')
    return side === 'albums' || side === 'portraits' || side === 'tours' ? side : 'front'
  })
  const strip = useRef<HTMLDivElement>(null)
  const actionToggle = useRef<HTMLButtonElement>(null)
  function closeActions() {
    if (!fullList || !wideActions()) return false
    toggleList(false)
    actionToggle.current?.focus({preventScroll:true})
    return true
  }
  useLayoutEffect(() => {
    if (wideActions()) toggleList(false)
  }, [room, theme?.memberId, wingId, panel])
  useEffect(() => {
    if (!fullList) return
    const outside = (event: Event) => {
      if (wideActions() && !actionToggle.current?.closest('footer')?.contains(event.target as Node)) toggleList(false)
    }
    const media = window.matchMedia('(min-width: 1024px)')
    const resize = () => toggleList(false)
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    media.addEventListener('change', resize)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
      media.removeEventListener('change', resize)
    }
  }, [fullList])
  useLayoutEffect(() => {
    if (strip.current) strip.current.scrollLeft = 0
  }, [room, theme, wing])
  function turn(next: typeof face) {
    show('')
    setFace(next)
    if (mode !== '3d') show(next === 'front' ? 'group' : next)
    else engine.current?.wall(next)
  }
  const spots = (wing ? wingSpots(wing) : plan(room, theme)).map((s) => {
    if (s.id === 'rest' && resting) return { ...s, title: '일어나기' }
    if (s.id === 'brew')
      return {
        ...s,
        title: coffee === 'ready' ? '빈 잔으로 바꾸기' : coffee === 'running' ? '커피 추출 중…' : s.title,
      }
    return s
  })
  function go(r: Room) {
    toggleList(false)
    sit(false)
    if (room !== r) previousRoom.current = [...previousRoom.current.slice(-15), room]
    if (room !== r || theme) sound('door')
    if (r === 'gallery') {
      if (wing) sound('door')
      setWing(undefined)
      setFace('front')
    }
    visit(undefined)
    setRoom(r)
    show('')
    near('')
  }
  function open(id: string, moment?: Moment) {
    if(id==='poster17'){
      go('mine');posterTab(true);show('design');return
    }
    if(id==='frames'&&room!=='mine'){go('mine');show('frames');return}
    if(id==='frame18'){if(room!=='mine')go('mine');show('frame18');return}
    if(id.startsWith('listen18/')){
      const [,album,index]=id.split('/')
      pickTrack(validPick(album,index));show('deck18');return
    }
    if(isAnnex(id)){
      go(originalRooms[id])
      if(id==='private')screenHall({series:'saved'})
      else show(originalPanels[id])
      return
    }
    if(id==='monthly'){if(room==='lobby')go('entry');show('monthly');return}
    if (id === 'cinema') {
      screenHall(wing?.id === 'signal' ? {series: 'signal'} : {})
      return
    }
    if (id === 'tv' && room === 'lounge') {
      if (tune.ch !== 1) setTune({ch: 1})
      show('tv')
      return
    }
    if (id.startsWith('wing-')) {
      const next = wingOf(id.slice(5))
      if (!next) return
      if (room !== 'gallery') go('gallery')
      else if (next !== wing) sound('door')
      setWing(next.id)
      setFace('front')
      show('')
      near('')
      return
    }
    if (id === 'tv' && wing?.id === 'signal') {
      play({ ch: 3 })
      return
    }
    if (id === 'goods-slogan') {
      changeGoods(4)
      show('goods')
      return
    }
    if (id === 'design') {posterTab(false);sit(false)}
    if (id === 'rest') {
      sit(!resting)
      sound('rustle')
      near('')
      return
    }
    if (id === 'brew') {
      if (coffee !== 'running') {
        brew(coffee === 'ready' ? 'empty' : 'running')
        sound(coffee === 'ready' ? 'switch' : 'coffee')
      }
      return
    }
    if (id === 'arena') {
      sit(false)
      returnTo(moment)
      priorPanel.current = panel
      lastFocus.current = document.activeElement as HTMLElement | null
      show(id)
      return
    }
    if (suites.has(id)) {
      if (room !== 'gallery' && !theme) setWing(undefined)
      sit(false)
      sound('door')
      setRoom('hall')
      visit(suites.get(id))
      near('')
      show('')
      return
    }
    if (id.startsWith('photo-')) {
      play({ ch: 2, member: id.slice(6) })
      return
    }
    if (id === 'stick') configure({ held: true })
    if (Object.hasOwn(spaces, id)) go(id as Room)
    else show(id)
  }
  const opener = useRef(open)
  opener.current = open
  useLayoutEffect(() => {
    const d = ref.current!,
      old = document.body.style.overflow
    window.dispatchEvent(new Event('haus:audio'))
    // An archive player may remain mounted under the modal.
    for(const frame of document.querySelectorAll<HTMLIFrameElement>('main iframe[src^="https://www.youtube-nocookie.com/embed/"]'))
      frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'https://www.youtube-nocookie.com')
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = old
    }
  }, [])
  const engine = useRef<Engine | null>(null)
  const latest = useRef<SceneData>({
    room,
    theme,
    coffee,
    decor,
    sample: trial?.view,
    magnets: selectedMagnets,
    day: weather.day,
    light: weather.light,
    rain: weather.rain,
    high, mood, lamp, level, map17, bear, rate,podong,waitingElsewhere,pat,lookAtBear,blend,vinyl,
    exhibits,selection17,framed,
    snapshot: snapshot.current,
    effects: effects.current,
    today: e.today,
    bindings,
    art,
    face,
    wing,
  })
  latest.current = {
    room,
    theme,
    coffee,
    decor,
    sample: trial?.view,
    magnets: selectedMagnets,
    day: weather.day,
    light: weather.light,
    rain: weather.rain,
    high, mood, lamp, level, map17, bear, rate,podong,waitingElsewhere,pat,lookAtBear,blend,vinyl,
    exhibits,selection17,framed,
    snapshot: snapshot.current,
    effects: effects.current,
    today: e.today,
    bindings,
    postal,
    deskNo,
    art,
    face,
    wing,
  }
  useLayoutEffect(() => {
    engine.current?.sync(latest.current)
  }, [
    room,
    theme,
    weather.light,
    weather.rain,
    e.today,
    high, mood, lamp, level, map17, bear, rate,podong,waitingElsewhere,pat,lookAtBear,blend,vinyl,
    art,
    face,
    wing,
    debug,
    resting,
    home.stick,
    spill,
    panel,
    tune.ch,
    powered,
  ])
  useEffect(() => {
    let done = false
    if (inArena || inCinema) return
    const el = host.current
    if (flat || !el || !('WebGL2RenderingContext' in window)) {
      status('2d')
      near('')
      return
    }
    const hints=deviceHints()
    let timer=0, generation=0, loading=false, failed=false
    let saved:RoomView|undefined
    // A short switch just pauses the render loop. A long absence releases the
    // context and textures, retaining only camera coordinates and quality state.
    function release(){
      generation++
      loading=false
      clearTimeout(timer)
      if(engine.current){
        saved=engine.current.checkpoint()
        engine.current.dispose()
        engine.current=null
      }
    }
    function resume(){
      clearTimeout(timer)
      if(done||failed||document.hidden||engine.current||loading)return
      const ticket=++generation
      loading=true
      status('loading')
      function fail(){
        if(done||ticket!==generation)return
        loading=false
        engine.current=null
        if(document.hidden)return
        failed=true
        near('')
        status('2d')
      }
      const startedAt=performance.now()
      void import('./scene').then(m=>{
        if(done||ticket!==generation)return
        loading=false
        if(document.hidden)return
        engine.current=m.mount(el!,latest.current,near,id=>opener.current(id),fail,startedAt,saved)
        status('3d')
      }).catch(fail)
    }
    function visibility(){
      clearTimeout(timer)
      if(!document.hidden){resume();return}
      timer=window.setTimeout(()=>{if(document.hidden)release()},releaseAfter(hints.mobile,hints.low))
    }
    const events=new AbortController(),options={signal:events.signal}
    document.addEventListener('visibilitychange',visibility,options)
    document.addEventListener('freeze',release,options)
    document.addEventListener('resume',resume,options)
    window.addEventListener('pagehide',release,options)
    window.addEventListener('pageshow',resume,options)
    resume()
    return ()=>{done=true;events.abort();release()}
  }, [flat, inArena, inCinema])
  useEffect(()=>{
    if(mode!=='3d'||panel)return
    function action(ev:KeyboardEvent){
      if(ev.defaultPrevented||ev.isComposing||ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey||
        ev.target instanceof Element&&ev.target.closest('input,select,textarea,[contenteditable]'))return
      if(ev.code==='KeyE'){ev.preventDefault();engine.current?.interact()}
      if(ev.code==='KeyM'){ev.preventDefault();toggleMap(v=>!v)}
      if(ev.code==='KeyF'&&document.pointerLockElement===null){
        ev.preventDefault();void engine.current?.freeLook().then(ok=>refused(!ok))
      }
    }
    window.addEventListener('keydown',action)
    return ()=>window.removeEventListener('keydown',action)
  },[mode,panel])
  useEffect(() => () => stopSound(), [])
  const stickHeld = useRef(home.stick.held)
  const oldArt = useRef(home.room.updatedAt)
  useEffect(() => {
    if (home.stick.held !== stickHeld.current) sound('stick', 0.36)
    if (room === 'mine' && home.room.updatedAt !== oldArt.current) sound('frame')
    oldArt.current = home.room.updatedAt
    stickHeld.current = home.stick.held
  }, [home.stick.held, home.room.updatedAt, room])
  function back() {
    if (inArena || inCinema) {
      show(priorPanel.current)
      requestAnimationFrame(() => {
        const target = lastFocus.current
        if (target?.isConnected) target.focus()
        else
          ref.current?.querySelector<HTMLButtonElement>(priorPanel.current ? '.hsSheet header button' : inCinema ? '[data-cinema-entry]' : '[data-arena-entry]')?.focus()
      })
    } else if (panel) show('')
    else if (resting) sit(false)
    else if (wing) go('gallery')
    else if (theme) {
      visit(undefined)
      near('')
    } else if (previousRoom.current.length) {
      setRoom(previousRoom.current.pop()!)
      near('')
    } else exit()
  }
  const isGallery =
    panel === 'albums' || panel === 'portraits' || panel.startsWith('album-') || panel.startsWith('face-')
  const title = H(
    (panel.startsWith('foil-') ? '시즌 팩 개봉' : '') ||
    (panel.startsWith('album-')
      ? '음반 정보'
      : panel.startsWith('face-')
        ? '멤버 사진'
        : panel === 'portraits'
          ? '멤버 사진 S01 – S24'
          : panel === 'albums'
            ? '발매 음반'
            : '') ||
    (panel === 'graduation' ? '졸업 기념 액자' : '') ||
    spots.find((s) => s.id === panel)?.title ||
    exhibitsIndex[panel] ||
    (
      {
        deck18:L('레코드와 트랙','Records and tracks','レコードと曲'),
        prints18:L('사진 선별','Photo selection','写真を選ぶ'),
        collection18:L('내 소장품','My collection','コレクション'),
        year18:'MY 2026 WITH tripleS',frame18:L('내 방 기념 액자','My frame','記念フレーム'),
        tour176:L('24개의 방','24 rooms','24の部屋'),
        cafe176:L('커피 메뉴','Coffee menu','カフェメニュー'),
        bear17:L('포동이','Podong','ポドン'),
        museum: '전시관 지도',
        notes: '전시 해설',
        goods: '굿즈 꺼내기',
        design: '방 꾸미기',
        creator: '제작자 휴대폰',
        seoul: '서울 창가',
        journal: '활동 기록',
        capture: '포토존',
        book: '방명록',
        hunt: 'Signal Hunt',
      } as Record<string, string>
    )[panel] ||
    'HAUS')
  return (
    <dialog
      className="hs"
      data-concert={home.stick.held && home.stick.concert}
      ref={ref}
      aria-label="THE 24TH HAUS"
      onPointerDownCapture={unlock}
      onKeyDownCapture={unlock}
      data-room={room}
      data-wing={wing?.id}
      data-level={level}
      data-podong={bear?podong:'away'}
      data-suite={theme?.memberId}
      onKeyDown={(ev) => {
        if (ev.key !== 'Escape' || ev.defaultPrevented || ev.nativeEvent.isComposing) return
        if (closeActions()) {
          ev.preventDefault()
          return
        }
        const target = ev.target as HTMLElement
        if (!target.closest('.hsSheet') || target.closest('dialog') !== ev.currentTarget) return
        if (target instanceof HTMLInputElement && target.type === 'search' && target.value) return
        ev.preventDefault()
        if (!ev.repeat) back()
      }}
      onCancel={(ev) => {
        if (ev.target !== ev.currentTarget) return
        ev.preventDefault()
        if (closeActions()) return
        if (inCinema ? !cinemaCancel.current?.() : !inArena || !arenaCancel.current?.()) back()
      }}
      onClose={(ev) => {
        // Chrome can send a non-cancelable close on repeated Back requests.
        // While HAUS is still mounted, back() only dismissed the inner view.
        const dialog = ev.currentTarget
        if (ev.target === dialog && ref.current === dialog && dialog.isConnected && !dialog.open) dialog.showModal()
      }}
    >
      <audio hidden {...player.props}/>
      {inCinema ? (
        <Suspense fallback={<div className="hsFlat" role="status">{H('시네마 입장 중…')}<button onClick={back}>{H('돌아가기')}</button></div>}>
          <Cinema play={play} exit={back} admission={admission} cancelRef={cinemaCancel} />
        </Suspense>
      ) : inArena ? (
        <Suspense
          fallback={
            <div className="hsFlat" role="status">
              {H('장충체육관으로 입장 중…')}<button onClick={back}>{H('돌아가기')}</button>
            </div>
          }
        >
          <Arena cancelRef={arenaCancel} moment={target} exit={back} high={high} flat={flat} debug={debug} />
        </Suspense>
      ) : (
        <>
          <header inert={editing}>
            <button onClick={exit}>{H('돌아가기')}</button>
            <strong>
              <img className="hpMark" alt="" src={asset('media/haus/mark.webp')} />
              THE 24TH <i>HAUS</i>
            </strong>
            <button onClick={() => show('options')}>{mode === '2d' ? '2D' : '3D'} {H('설정')}</button>
          </header>
          <nav inert={editing} aria-label={H('HAUS 공간')}>
            {Object.entries(primary).map(([id, label]) => (
              <button
                key={id}
                aria-pressed={
                  (room === 'entry'
                    ? 'lobby'
                    : room === 'kitchen' || room === 'balcony'
                      ? 'lounge'
                      : room) === id
                }
                onClick={() => go(id as Room)}
              >
                {H(label)}
              </button>
            ))}
            <button data-cinema-entry onClick={() => open('cinema')}>{H('시네마')}</button>
            <button data-arena-entry onClick={() => open('arena')}>
              {H('공연장')}
            </button>
          </nav>
          <div className="hsStage" inert={editing}>
            <div
              className="hsCanvas"
              ref={host}
              onPointerMove={
                hint
                  ? (e) => {
                      if (e.buttons) showHint(false)
                    }
                  : undefined
              }
              onKeyDown={
                hint
                  ? (e) => {
                      if (/^(Arrow|Key[WASD])/.test(e.code)) showHint(false)
                    }
                  : undefined
              }
            />
            {!panel&&showPat&&walking&&<span onAnimationEnd={()=>petNote(false)} className="pat176" key={pat} role="status">{L('포동이가 기뻐해요','Podong is happy','ポドンが喜んでいます')} ♡</span>}
            {!panel&&mode==='3d'&&hint&&<span className="touch17">{L('왼쪽으로 걷고 오른쪽으로 둘러봐요','Move on the left, look on the right','左で移動 右で見回す')}</span>}
            {!panel && mode !== 'loading' && <Token room={room} hunt={hunt} done={() => show('hunt')} />}
            <Stick
              ch={tune.ch}
              playback={playback}
              onTv={panel === 'tv'}
              member={
                home.stick.autoColorEnabled && closeTo === 'wall' ? home.wall.slots[0]?.memberId : undefined
              }
            />
            {panel === 'tv' && (
              <TV
                cinema={() => screenHall({series: 'signal'})}
                mode={mode}
                view={(remote,zoom) => {
                  effects.current.tvRemote = remote
                  effects.current.tvZoom = zoom
                  engine.current?.sync(latest.current)
                }}
                tune={tune}
                setTune={setTune}
                leave={back}
                notifyPower={setPowered}
                onSpill={setSpill}
                signal={(playing, time, id) => {
                  playback.current = { playing, time, id }
                }}
              />
            )}
            {mode === 'loading' && (
              <div className="hsFlat" aria-busy="true">
                <img className="hpLoading" src={asset('media/haus/mark.webp')} alt="" />
                <span>{H('HAUS의 문을 열고 있어요')}</span> <progress aria-label={H('공간 불러오는 중')} />
              </div>
            )}
            {mode === '2d' && (
              <div className="hsFlat">
                {room==='mine'&&blogFrame?<img className="hsFlatPhoto187" src={blogFrame.url} alt={blogFrame.title} referrerPolicy="no-referrer"/>:
                  theme?.memberId === 'S12' ? <GradPrint onOpen={() => show('graduation')} /> : wing ? (
                  <img
                    style={{ width: 'min(36vw,22dvh)', height: 'min(36vw,22dvh)', objectFit: 'contain' }}
                    src={asset(wing.cover)}
                    alt=""
                  />
                ) : (
                  <img className="hpLoading" src={asset('media/haus/mark.webp')} alt="" />
                )}
                <b>
                  {theme
                    ? theme.memberId+' '+nameFor(theme.memberId)+L('의 방',' Room','の部屋')
                    : wing
                      ? noOf(wing) + ' ' + wing.name
                      : H(spaces[room])}{' '}
                  {H('2D 안내')}
                </b>
                {wing && <button onClick={() => show('notes')}>{H('전시 해설')}</button>}
                <span>{flat ? L('놓고 싶은 소품을 골라주세요','Choose an item to place','飾るアイテムを選んでください') : L('WebGL을 사용할 수 없어 2D로 열었어요','WebGL is unavailable　Using the 2D guide','WebGL が使えないため 2D で表示しています')}</span>
              </div>
            )}
            {room === 'lobby' && mode === '2d' && (
              <button className="hsSign" onClick={() => show('news')}>
                {H('상상을 전부 구현해버리기')}
                <br />
                <small>
                  {e.birthday ? nameFor(e.birthday.id)+L(' 생일',' Birthday','の誕生日') : e.events[0]?.title || H('오늘의 시그널')} {' '}
                  {e.progress}/3
                </small>
              </button>
            )}
            {theme && !panel && mode === '3d' && (
              <div className="hpPlaque" key={theme.memberId}>
                <span>
                  {theme.memberId}　{nameFor(theme.memberId)}
                </span>
                <i>{theme.memberId === 'S12' ? L('연지야, 졸업 축하해!','Congratulations on graduating, YeonJi!','ヨンジ、卒業おめでとう！') : theme.title}</i>
              </div>
            )}
            {closeTo && !panel && mode === '3d' && (
              <button
                className="hsPrompt"
                aria-label={(closeTo==='monthly'?postTitle:H(spots.find(s=>s.id===closeTo)?.title??'')) + L(' 상호작용',' Interact','・操作')}
                onClick={() => open(closeTo)}
              >
                {closeTo==='monthly'?postTitle:wording(H(spots.find((s) => s.id === closeTo)?.title ?? ''))}
                {room === 'gallery' && closeTo !== 'lobby' ? L(' 자세히 보기',' Details','・詳細') : ''}
              </button>
            )}
          </div>
          <footer inert={editing}>
            {home.error && <small>{L('저장 공간이 부족해 이 탭을 닫을 때까지만 남아요','Storage is full　Changes last until this tab closes','容量不足のためこのタブを閉じるまでの保存です')}</small>}
            <div className="hsLocation">
              <small>
                {theme
                  ? theme.memberId+' '+nameFor(theme.memberId)+L('의 방',' Room','の部屋')
                  : wing
                    ? noOf(wing) + ' ' + wing.name
                    : H(spaces[room])}
              </small>
              {mode === '3d' && hint && (
                <>
                  <small className="hsTouch">{L('왼쪽은 이동, 오른쪽은 둘러보기','Left to move, right to look','左で移動、右で見回す')}</small>
                  <small className="hsKeys"><span>WASD {L('이동','Move','移動')}</span><span>E {L('사용','Use','操作')}</span><span>F {L('자유 시점','Look','視点')}</span><span>M {L('지도','Map','地図')}</span></small>
                </>
              )}
              {mode==='3d'&&<button className="map17" aria-pressed={map17} onClick={()=>toggleMap(!map17)}>{L('미니맵','Map','マップ')}</button>}
              <button className="more17" ref={actionToggle} aria-controls="haus-actions" aria-expanded={fullList} onClick={()=>toggleList(!fullList)}>{fullList?L('접기','Fold','閉じる'):L('전체 동작','Actions','操作一覧')}</button>
              <button
                aria-pressed={audio}
                aria-label={H('공간 효과음')}
                onClick={() => {
                  soundPreference(!audio)
                  setAudio(!audio)
                }}
              >
                {H('효과음')} {audio ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="hsRow" id="haus-actions" data-list={fullList} ref={strip}
              onClick={(ev) => {
                if (ev.target instanceof Element && ev.target.closest('button')) closeActions()
              }}>
              {player.song&&<span className="mini18">
                <button onClick={()=>{if(player.song&&player.song.album!==studio18.album)pickTrack(player.song);show('deck18')}}>♫　{title18(player.song)}</button>
                <button aria-label={player.playing?L('일시정지','Pause','一時停止'):L('재생','Play','再生')} onClick={()=>void player.start(player.song!)}>{player.playing?'Ⅱ':'▶'}</button>
                <button aria-label={L('재생 종료','Stop','停止')} onClick={player.stop}>×</button>
              </span>}
              {(room==='lounge'||room==='mine'||room==='gallery'&&!wing)&&<button data-pin={room!=='mine'} className="discEntry18" aria-label={L('레코드와 트랙','Records and tracks','レコードと曲')} onClick={()=>show('deck18')}>{L('레코드와 트랙','Records and tracks','レコードと曲')}</button>}
              {room==='mine'&&<button data-pin onClick={()=>show('prints18')}>{L('사진 선별','Photo selection','写真を選ぶ')}</button>}
              {room==='gallery'&&!wing&&<button data-pin onClick={()=>show('collection18')}>{L('소장품과 티켓','Collection & tickets','コレクションとチケット')}</button>}
              {(room==='mine'||room==='lobby')&&<button onClick={()=>show('year18')}>MY 2026</button>}
              {(room==='mine'||walking)&&<button data-pin={room==='mine'||room==='lobby'||room==='hall'} onClick={()=>show('bear17')}>{L('포동이','Podong','ポドン')}</button>}
              {room==='lobby'&&<button onClick={()=>{go('entry'); show('post')}}>{mail}</button>}
              {(room==='entry'||room==='lounge')&&<button onClick={()=>show('post')}>{resumeDesk?L('읽던 호 이어보기','Resume reading','続きから読む'):mail}</button>}
              {(room==='entry'||room==='lounge'||room==='lobby')&&<button data-pin={room!=='lounge'} data-testid="monthly-post" onClick={()=>open('monthly')}>{newMonth}</button>}
              {(room==='hall'||room==='lobby')&&<button data-pin onClick={()=>show('tour176')}>{L('24개의 방','24 rooms','24の部屋')}</button>}
              {theme&&mode==='3d'&&<>
                <button onClick={()=>engine.current?.inspect('signature')}>{L('작품 벽 보기','Art wall','作品の壁')}</button>
                <button onClick={()=>engine.current?.inspect('origin')}>{L('처음 시점','Original view','最初の視点')}</button>
              </>}
              {room==='kitchen'&&<button data-pin onClick={()=>show('cafe176')}>{L('커피 메뉴','Coffee menu','カフェメニュー')}</button>}
              {room==='mine'&&<button data-pin onClick={()=>show('shelf')}>{L('내 방 책장','My bookshelf','本棚')}</button>}
              {theme&&<button onClick={()=>show('press')}>{nameFor(theme.memberId)} {L('화보 읽기','Edition','画報')}</button>}
              {theme?.memberId === 'S12' && <button data-pin className="hrGradOpen" onClick={() => show('graduation')}>{H('졸업 기념 액자')}</button>}
              {theme && <button onClick={() => screenHall({member: theme.memberId})}>{nameFor(theme.memberId)} {L('상영표','Showtimes','上映予定')}</button>}
              {room === 'lobby' && <button onClick={() => open('S12')}>{H('연지 졸업 기념')}</button>}
              {room === 'mine' && (
                <>
                  <button data-pin onClick={() => open('design')}>{H('방 꾸미기')}</button>
                  {mode === '3d' && !resting && <button data-pin onClick={() => engine.current?.inspect('desk')}>{L('책상 보기','Desk view','机を見る')}</button>}
                  <button data-pin onClick={() => open('goods')}>{H('굿즈 꺼내기')}</button>
                </>
              )}
              {room === 'gallery' && <button data-pin onClick={() => show('museum')}>{H('전시관 지도')}</button>}
              {wing && (
                <>
                  <button data-pin onClick={() => show('notes')}>{H('전시 해설')}</button>
                  <button data-pin onClick={() => open('wing-' + beside(wing, 1).id)}>{H('다음 관')}</button>
                  <button data-pin onClick={() => open('wing-' + beside(wing, -1).id)}>{H('이전 관')}</button>
                  <button data-pin onClick={() => go('gallery')}>{H('본관으로')}</button>
                  <button onClick={() => show('capture')}>{H('포토존')}</button>
                  {mode === '3d' && <button onClick={() => turn('front')}>{H('입구 시점')}</button>}
                </>
              )}
              {theme && (
                <button onClick={() => (wingId ? open('wing-' + wingId) : show('museum'))}>
                  {H(wingId ? '전시관으로' : '전시관 지도')}
                </button>
              )}
              {theme && editions[theme.memberId] && (
                <button onClick={() => show('journal')}>{theme.memberId} {H('활동 기록')}</button>
              )}
              {spots
                .filter((s) => quickActions.has(s.id))
                .map((s) => (
                  <button
                    key={s.id} data-pin={room==='mine'?s.id==='delivery':pinnedSpots.has(s.id)}
                    disabled={(s.id === 'brew' && coffee === 'running') || (s.id === 'rest' && mode !== '3d')}
                    onClick={() => open(s.id)}
                  >
                    {wording(H(s.title))}
                  </button>
                ))}
              {mode === '3d' && !resting && (room === 'mine' || room === 'kitchen') && (
                <button onClick={() => engine.current?.inspect()}>
                  {H(room === 'mine' ? '침대 보기' : '머신 가까이 보기')}
                </button>
              )}
              {room === 'lobby' && quick && (
                <button onClick={() => open('arena', quick.m)}>{L(quick.label,quick.label.replace(/^남긴 순간 보기|^이어보기/,'Resume'),quick.label.replace(/^남긴 순간 보기|^이어보기/,'続きから'))}</button>
              )}
              {room === 'lobby' && <button data-pin onClick={() => open('arena')}>{H('장충 공연장')}</button>}
              {room === 'mine' && <button onClick={() => show('creator')}>{H('휴대폰')}</button>}
              {room !== 'gallery' && room !== 'balcony' && room !== 'entry' && (
                <button onClick={() => show('seoul')}>{H('서울 창가')}</button>
              )}
              {room === 'gallery' && !wing && (
                <>
                  <button data-pin onClick={() => show('guide')}>{H('전시 안내')}</button>
                  <button onClick={() => turn('albums')}>{H('음반 벽')}</button>
                  <button onClick={() => turn('portraits')}>{H('멤버 벽')}</button>
                  <button onClick={() => turn('tours')}>{H('공연 벽')}</button>
                  <button onClick={() => turn('front')}>{H('입구 시점')}</button>
                  <button onClick={() => show('capture')}>{H('포토존')}</button>
                  <button onClick={() => show('seoul')}>{H('서울 창가')}</button>
                </>
              )}
              {room === 'lobby' && <button onClick={() => go('gallery')}>{H('음반과 멤버 전시실')}</button>}
              {room === 'hall' && !theme && <button data-pin onClick={() => show('portraits')}>{H('24명 보기')}</button>}
              {room !== 'gallery' && !theme && (
                <button aria-label={H('시그널')+' ' + hunt.progress + '/3'} onClick={() => show('hunt')}>
                  {H('시그널')} {hunt.progress}/3
                </button>
              )}
              {room === 'lobby' && <button onClick={() => show('book')}>{H('방명록')}</button>}
              {(room==='mine'||(mode==='3d'&&room!=='gallery'&&!wing)) && <button onClick={() => show('capture')}>{H('포토존')}</button>}
              {room === 'lounge' && <button onClick={() => show('creator')}>{H('휴대폰')}</button>}
              {spots
                .filter((s) => !quickActions.has(s.id)&&s.id!=='deck18')
                .filter((s) =>
                  room === 'gallery'
                    ? ['albums', 'portraits'].includes(s.id)
                    : !(room === 'lobby' && s.id === 'gallery'),
                )
                .map((s) => (
                  <button
                    key={s.id} data-pin={room==='mine'?s.id==='delivery':pinnedSpots.has(s.id)}
                    data-near={s.id===closeTo}
                    onClick={() => open(s.id)}
                    style={{ borderColor: members.find((m) => m.id === s.id)?.color }}
                  >
                    {H(s.title)}{s.id==='delivery'?' '+e.deliveries:''}
                  </button>
                ))}
              {room!=='mine'&&!walking&&<button data-pin={room==='lobby'||room==='hall'} onClick={()=>show('bear17')}>{L('포동이','Podong','ポドン')}</button>}
              {theme && <button data-pin onClick={() => show('portraits')}>{H('다른 멤버의 방')}</button>}
            </div>
          </footer>
          {printView && <Suspense fallback={<div className="hsFlat" role="status">WAV EDITIONS<button onClick={back}>{L('닫기','Close','閉じる')}</button></div>}>
            <BookRoom year={()=>show('year18')} monthly={readCopy} today={e.today} panel={panel==='post'&&resumeDesk?'press':panel} member={panel==='post'&&resumeDesk?issueMember(deskNo):theme?.memberId} issue={panel==='post'&&resumeDesk?String(deskNo):q.get('issue')} close={back}/>
          </Suspense>}
          {(mailView||readView)&&<Suspense fallback={<div className="hsFlat" role="status">{postTitle}<button onClick={back}>{L('닫기','Close','閉じる')}</button></div>}>
            <MonthlyHaus period={readView?monthly.slice(0,7):month} member={readView?monthly.slice(8) as MemberId:recipient}
              read={readCopy} reading={readView} close={back} shelve={()=>{go('mine');show('shelf')}}/>
          </Suspense>}
          {panel && !printView && !readView && !mailView && panel !== 'tv' && (
            <div
              className={trial ? 'hsVeil hrPreview' : 'hsVeil'}
              onClick={(ev) => {
                if (!trial && ev.target === ev.currentTarget) back()
              }}
            >
              <section
                key={panel}
                className="hsSheet"
                role={editing ? 'dialog' : undefined}
                aria-modal={editing || undefined}
                aria-label={editing ? title : undefined}
              >
                <header>
                  <b>{panel === 'options' ? H('공간 설정') : title}</b>
                  <button autoFocus onClick={back}>
                    {H('닫기')} ×
                  </button>
                </header>
                {panel !== 'goods' && panel !== 'design' && panel !== 'guide' && panel !== 'tickets' && (
                  <Bookmark id={panel} />
                )}
                <SourceArea183 always={panel==='options'}>
                {panel==='rotation'&&!blogFrame&&<Suspense fallback={null}><Year18 open={open} frameOnly/></Suspense>}
                {panel==='year18'||panel==='frame18'?<Suspense fallback={<progress/>}><Year18 open={open} chapter={panel==='frame18'?'2':q.get('chapter')}/></Suspense>:panel==='deck18'||panel==='prints18'||panel==='collection18'?
                  <Suspense fallback={<progress/>}><AnnexPanel panel={panel} player={player} pick={chosen} choose={pickTrack} open={open} play={play}/></Suspense>:
                 panel==='tour176'?<Tour176 seen={seen} here={theme?.memberId} open={open}/>:panel==='cafe176'?<CoffeeBar coffee={coffee} blend={blend} pick={chooseBeans} press={()=>open('brew')}/>:panel==='bear17'?<PodongPanel remote={waitingElsewhere} mode={podong} held={bear} pet={pat} change={care}/>: panel === 'museum' || panel === 'notes' ? (
                  <Suspense fallback={<p>{H('전시 정보를 펼치고 있어요')}</p>}>
                    <Museum wing={wing} panel={panel} open={open} play={play} />
                  </Suspense>
                ) : panel.startsWith('foil-') ? (
                  <Parcel
                    starting={panel}
                    leave={() => show(wing?.id === 'objekt' ? 'notes' : 'collection')}
                  />
                ) : panel === 'goods' && room === 'mine' ? (
                  <Suspense fallback={<p>{H('굿즈를 꺼내고 있어요')}</p>}>
                    <Goods tab={goodsTab} choose={changeGoods} open={open} play={play} />
                  </Suspense>
                ) : panel === 'design' && room === 'mine' ? (
                  <Suspense fallback={<p>{H('방을 준비하고 있어요')}</p>}>
                    <DesignRoom initialTab={posterEdit?2:0} onTry={preview} done={() => show('')} webgl={mode === '3d'} />
                  </Suspense>
                ) : panel === 'lift' ? (
                  <Lift from={room} arrive={go} />
                ) : panel === 'fridge' ? (
                  <MagnetBoard open={open} />
                ) : panel === 'hunt' ? (
                  <Hunt hunt={hunt} go={go} />
                ) : panel === 'book' ? (
                  <Book owner={q.get('owner')} />
                ) : panel === 'capture' ? (
                  <Capture mine={room==='mine'} source={snapshot.current} gallery={room === 'gallery'} />
                ) : panel === 'stick' ? (
                  <Controls />
                ) : panel === 'options' ? (
                  <>
                    <div className="hsRow">
                      <button
                        aria-pressed={level==='eco' && !flat && mode === '3d'}
                        onClick={() => {
                          adjust('eco')
                        }}
                      >
                        {H('3D 절약')}
                      </button>
                      <button className="pc17" aria-pressed={level==='balanced'&&!flat} onClick={()=>adjust('balanced')}>{L('3D 균형','Balanced','バランス')}</button>
                      <button
                        aria-pressed={level==='sharp' && !flat && mode === '3d'}
                        onClick={() => {
                          adjust('sharp')
                        }}
                      >
                        {H('3D 선명')}
                      </button>
                      <button className="pc17" aria-pressed={level==='ultra'&&!flat} onClick={()=>adjust('ultra')}>{L('3D 최고','Ultra','最高')}</button>
                      <button
                        aria-pressed={mode === '2d'}
                        onClick={() => {
                          sit(false)
                          setFlat(true)
                        }}
                      >
                        {H('2D 안내')}
                      </button>
                    </div>
                    {!flat&&mode==='3d'&&<fieldset className="rates173">
                      <legend>{L('최대 프레임 속도','Frame rate limit','フレームレート上限')}</legend>
                      <div className="hsRow">{([0,30,60,120] as const).map(n=><button key={n} className={n===120?'pc17':''}
                        aria-pressed={(rate===120&&deviceHints().mobile?60:rate)===n}
                        onClick={()=>pickRate(n)}>{n?n+' FPS':L('자동','Auto','自動')}</button>)}</div>
                      <p>{L('자동은 기기와 사용 시간에 맞춰 상한을 조절해요　영상 재생 속도는 유지돼요','Auto adjusts the limit for your device and session length without changing video speed','自動では端末と使用時間に応じて上限を調整します　動画の速度は変わりません')}</p>
                    </fieldset>}
                    {!flat&&mode==='3d'&&<div className="hsRow pc17">
                     <button onClick={()=>{void engine.current?.freeLook().then(ok=>{refused(!ok);if(ok)show('')})}}>{L('자유 시점','Free look','自由視点')}  F</button>
                     <span>{L('Esc로 해제','Esc to release','Esc で解除')}</span>
                     {lookError&&<p>{L('이 브라우저에서는 드래그로 둘러보세요','Drag to look around in this browser','ドラッグで見回してください')}</p>}
                    </div>}
                    {home.stick.held && <div className="hsRow">
                      <button onClick={() => show('stick')}>{L('응원봉 설정','Lightstick settings','ペンライト設定')}</button>
                      <button onClick={() => configure({ held: false })}>{L('응원봉 내려놓기','Put lightstick away','ペンライトを置く')}</button>
                    </div>}
                    <p>
                      <span className="pc17">{L('노트북은 균형, 큰 모니터는 최고로 시작해 보세요','Try Balanced on laptops and Ultra on large screens','ノート PC ではバランス、大画面では最高がおすすめです')}<br/></span>
                      {L('3D 선명에서는 시선이 멈추면 사진과 글자를 더 또렷하게 그려요','Sharp restores image and text detail when you stop moving','高精細では停止中に写真や文字が鮮明になります')}
                    </p>
                    {high && !flat && mode==='3d' && <>
                     <div className="hsRow" role="group" aria-label={H('실내 조명')}>
                      {(['자연스러운 빛','따뜻한 조명','영화 감상'] as const).map((v,i)=><button key={v}
                       aria-pressed={i===mood} onClick={()=>setMood(i as 0|1|2)}>{H(v)}</button>)}
                     </div>
                     <div className="weLamps">
                      <label>{H('간접조명 밝기')} <span>{lamp.power}%</span>
                      <input aria-label={H('간접조명 밝기')} type="range" min={15} max={135} step={5} value={lamp.power} onChange={ev=>setLamp({...lamp,power:ev.currentTarget.valueAsNumber})}/></label>
                      <label>{H('색온도')} <span>{lamp.kelvin} K</span>
                      <input aria-label={H('간접조명 색온도')} type="range" min={2600} max={5400} step={100} value={lamp.kelvin} onChange={ev=>setLamp({...lamp,kelvin:ev.currentTarget.valueAsNumber})}/></label>
                      <button onClick={()=>{setMood(0);setLamp({power:100,kelvin:3500})}}>{H('기본 조명')}</button>
                     </div>
                     <p>{H('실내 조명만 바뀌어요　영상과 전시 사진의 색은 그대로예요')}</p>
                    </>}
                    <div className="hsRow">
                      <button aria-pressed={debug} onClick={() => setDebug(!debug)}>
                        {H('성능 표시')} {debug ? 'ON' : 'OFF'}
                      </button>
                      <button
                        aria-pressed={audio}
                        onClick={() => {
                          soundPreference(!audio)
                          setAudio(!audio)
                        }}
                      >
                        {H('공간 효과음')} {audio ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <p>
                      {L('왼쪽을 누른 채 움직여 걷고 오른쪽을 드래그해 둘러보세요　바닥을 탭해도 이동해요　PC에서는 WASD와 방향키로 걷고 Shift로 달릴 수 있어요',
                        'Drag on the left to move and on the right to look around　Tap the floor to walk　On a computer use WASD or the arrows and hold Shift to run',
                        '左で移動、右で視点を操作します　床のタップでも移動できます　PC では WASD または矢印キーで歩き、Shift で走ります')}
                    </p>
                    {debug && (
                      <p>
                        {L('이동 중에는 3D FPS와 드로우콜을 표시해요 IDLE은 다시 그릴 필요가 없는 상태예요 MiB는 장면 텍스처 추정량, T0~3은 이용 시간 단계예요 3D 준비 시간은 모듈 요청부터 첫 프레임 제출까지 측정해요 TV의 UI Hz는 브라우저의 화면 갱신 콜백 빈도예요 영상 자체의 FPS는 측정하지 않아요','FPS and draw calls are shown during movement　IDLE means no redraw　MiB estimates scene textures　T0–3 tracks usage time　3D measures time to the first submitted frame　UI Hz tracks browser callbacks, not video frames','移動時に FPS と描画回数を表示します　IDLE は描画待機、MiB はテクスチャの推定容量、T0～3 は利用時間の段階です　3D は初回描画までの時間、UI Hz はブラウザの更新頻度です')}
                      </p>
                    )}
                  </>
                ) : panel === 'seoul' ? (
                  <SeoulView {...weather} ambience={v=>{setLamp({power:v?.power??100,kelvin:v?.kelvin??3500});setMood(v?.mood??0)}}/>
                ) : panel === 'creator' ? (
                  <>
                    <CreatorPhone />
                    <Pocket open={open} />
                  </>
                ) : panel === 'tickets' ? (
                  <>
                    <Moments watch={(m) => open('arena', m)} />
                    <RoomPanel panel="tickets" q={q} play={play} />
                  </>
                ) : panel === 'pulse' ? (
                  <Suspense fallback={<p>기록을 확인하고 있어요</p>}>
                    <Readings play={play} />
                  </Suspense>
                ) : Object.hasOwn(exhibitsIndex, panel) ? (
                  <ExhibitionGuide panel={panel} open={open} turn={turn} />
                ) : isGallery ? (
                  <Gallery panel={panel} open={open} play={play} />
                ) : panel === 'graduation' && theme?.memberId === 'S12' ? (
                  <Graduation showFilms={() => screenHall({member:'S12'})} />
                ) : panel === 'journal' && theme ? (
                  <Journal theme={theme} open={open} />
                ) : theme ? (
                  <Suite theme={theme} panel={panel} play={play} open={open} />
                ) : panel === 'news' ? (
                  <>
                    <h2>{e.today} 오늘의 소식</h2>
                    {e.birthday && <p>{e.birthday.ko} 생일</p>}
                    {e.events.map((x) => (
                      <p key={x.id}>{wording(x.title)}</p>
                    ))}
                    <button
                      onClick={() => {
                        go('mine')
                        show('rotation')
                      }}
                    >
                      내 방 기념 액자
                    </button>
                  </>
                ) : panel === 'delivery' || panel === 'drawer' ? (
                  <>{panel==='delivery'&&<><button onClick={()=>show('post')}>{mail}</button><button onClick={()=>open('monthly')}>{newMonth}</button></>}<Parcel drawer={panel === 'drawer'} /></>
                ) : room === 'mine' && panel !== 'stick' ? (
                  <RoomPanel panel={panel} q={q} play={play} />
                ) : (
                  <p>{title.includes('준비 중') ? title : title + ' 준비 중'}</p>
                )}
                </SourceArea183>
              </section>
            </div>
          )}
        </>
      )}
    </dialog>
  )
}
