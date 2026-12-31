import { fitPhoto, type PhotoSettings } from './camera176'
import {makePodong,type Companion} from './podong176'
import {cadence,FrameClock,intervalForStreet,deviceHints,type Rate} from './power173'
import { glass as tvGlass, tvFrame, alignTV } from './tvFrame'
import { deskView } from './roomLayout167'
import { bedSeat, type Design } from './furnishing'
import { latch } from './sunroom'
import * as T from 'three'
import { type Room } from './plan'
import { suites } from './MemberSuite'
import { lightstick, baseY } from './lightstickModel'
import { decorate } from './interior'
import { Surfaces } from './surfaces'
import { bounds, damp, ease, input, limit, walkSpeed, type Point } from './motion'
import {locator17} from './locator17'
import { Quality,cpuRatio,softwareRasterizer,type Level17 } from './quality'
import { sound, rainDistance } from './foley'
export type SceneData = {
  rate?:Rate
  level?:Level17
  map17?:boolean
  bear?:boolean
  podong?:Companion
  waitingElsewhere?:boolean
  pat?:number
  lookAtBear?:number
  selection17?:(string|undefined)[]
  bindings?: number
  postal?:{recipient:import('../../data/model').MemberId;spines:string[];received:boolean}
  deskNo?:number
  decor: Design
  sample?: 'front' | 'bed' | 'poster' | 'desk'
  magnets: import('../../data/model').MemberId[]
  coffee: string
  blend?:number
  vinyl?:string
  framed?:boolean
  theme?: import('./MemberSuite').MemberTheme
  snapshot: import('./Capture').Snapshot
  effects: {
    tv: boolean
    reading?: boolean
    tvRemote?:boolean
    tvZoom?:boolean
    ambient: string
    concert: boolean
    held: boolean
    stickColor: string
    blocked: boolean
    debug: boolean
    resting: boolean
  }
  exhibits: ReturnType<typeof import('./Exhibits').useExhibits>
  room: Room
  day: boolean
  light: import('./weather').Light
  rain: boolean
  high: boolean
  lamp?:{power:number;kelvin:number}
  mood?:0|1|2
  wing?: import('./museum').Wing
  face: 'albums' | 'portraits' | 'front' | 'tours'
  today: string
  art: string
}
export type Engine = {
  checkpoint:()=>RoomView
  interact:()=>void
  freeLook:()=>Promise<boolean>
  inspect: (part?: 'desk'|'signature'|'origin') => void
  wall: (side: SceneData['face']) => void
  sync: (data: SceneData) => void
  dispose: () => void
}
const keyOf = (d: SceneData) => d.theme?.memberId ?? (d.wing ? 'wing-' + d.wing.id : d.room)
const eyeHeight = 1.6
type Pose = { x: number; z: number; y: number; yaw: number; pitch: number; fov: number }
export type RoomView={key:string;pose?:Pose;elapsed:number;scale:number;landscape:boolean}
const planPose = (p: Pose, q: Pose, f: number): Pose => ({
  x: p.x + (q.x - p.x) * f,
  y: p.y + (q.y - p.y) * f,
  z: p.z + (q.z - p.z) * f,
  yaw: p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * f,
  pitch: p.pitch + (q.pitch - p.pitch) * f,
  fov: p.fov + (q.fov - p.fov) * f,
})
export function mount(
  host: HTMLDivElement,
  initial: SceneData,
  near: (s: string) => void,
  open: (s: string) => void,
  fail: () => void,
  startedAt: number,
  saved?:RoomView,
): Engine {
  const {mobile,low}=deviceHints()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Size the drawing buffer before getContext. Resizing an existing WebGL canvas
  // immediately after generating the wall atlas can force a blocking GPU flush.
  const q = new Quality()
  // On constrained devices prioritize a detailed still frame and full-size video.
  const limited=mobile&&low
  const clock=new FrameClock()
  if(saved){q.elapsed=saved.elapsed;q.scale=saved.scale}
  let lastActivity=performance.now()
  const rateLimit=()=>cadence(pending.rate||0,mobile,low,!pending.high,q.tier)
  const dprAt=(still:boolean,tv:boolean)=>!mobile || tv ? devicePixelRatio :
    Math.min(devicePixelRatio,limited?(still?1.65:1.1):still?2.5:q.tier?1.35:1.6)
  const canvas = document.createElement('canvas')
  const initialRatio = q.profile(
    host.clientWidth,
    host.clientHeight,
    dprAt(true,initial.effects.tv),
    mobile,
    initial.high,
    initial.effects.tv,true,initial.level,
  ).ratio
  canvas.width = Math.max(1, Math.floor(host.clientWidth * initialRatio))
  canvas.height = Math.max(1, Math.floor(host.clientHeight * initialRatio))
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: initial.high && (!mobile || (!limited && (devicePixelRatio || 1) < 2.6)),
    alpha: false,
    stencil: false,
    powerPreference: mobile||!initial.high?'low-power':'high-performance',
  })
  const software=softwareRasterizer(renderer.getContext())
  const stats = document.createElement('output')
  stats.className = 'hsStats'
  stats.hidden = true
  stats.setAttribute('aria-live', 'off')
  canvas.setAttribute('aria-label', 'HAUS 3D 공간')
  host.append(canvas, stats)
  const locator=locator17(host)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(65, 1, 0.038, 28)
  cam.rotation.order = 'YXZ'
  const fill = new T.HemisphereLight(),
    sun = new T.DirectionalLight()
  scene.add(fill, sun, sun.target)
  sun.shadow.mapSize.set(mobile && (!initial.high||limited) ? 512 : 1024, mobile && (!initial.high||limited) ? 512 : 1024)
  Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, bottom: -4.6, top: 4.6, near: 0.12, far: 15 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.013
  sun.shadow.bias = -0.00035
  sun.shadow.radius = 2
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0),
    pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    at = new T.Vector3()
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
  const dense=initial.high && (!software||initial.level==='ultra') && !limited && renderer.capabilities.maxTextureSize>=2048 && (!memory||memory>=4)
  const finishes = new Surfaces(initial.day, redraw,dense?1.5:1,Math.min(initial.high&&!limited?8:2,renderer.capabilities.getMaxAnisotropy()||1))
  const seat: Pose = { x: 0, y: tvGlass.y, z: 1.048, yaw: 0, pitch: 0, fov: 60 }
  const pose: Pose = { x: 0, y: eyeHeight, z: 0, yaw: 0, pitch: 0, fov: 65 }
  let active = initial,
    pending = initial,
    world: ReturnType<typeof decorate> | undefined,
    collision: ReturnType<typeof bounds>
  let companion:ReturnType<typeof makePodong>|undefined
  let lastPat=initial.pat,looked=initial.lookAtBear,previousKey=''
  function dropCompanion(){
    companion?.dispose()
    companion=undefined
    delete host.dataset.companion
  }
  let travel = 0,
    leaving = false,
    entering = false,
    hinge: T.Group | undefined,
    angle = 0,
    arrange = 0
  let seated = false,
    prior: Pose | undefined,
    cameraMove: { from: Pose; to: Pose; t: number; cut?: boolean } | undefined
  let path: Point[] = [],
    vx = 0,
    vz = 0,
    distance = 0,
    foot = 1,
    closest = '',
    bob = 0,
    wasWalking = false
  let width = 0,
    height = 0,
    ratio = 0,
    needs = true,
    raf = 0,
    previous = 0,
    lastSample = 0,
    foreground = performance.now(),
    disposed = false
  let probe = 0,
    uiStart = 0,
    uiFrames = 0,
    uiHz = 0,
    readyMs = 0
  let statTime = 0,
    lastCalls = 0,
    tri = 0,
    idleTimer = 0
  const ambient = new T.Color(),
    target = new T.Color()
  function wake() {
    if (!disposed && !raf && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function redraw() {
    needs = true
    wake()
  }
  function blocked() {
    return disposed || pending.effects.blocked || pending.effects.tv || leaving || !!cameraMove
  }
  const control = input(
    canvas,
    blocked,
    (keep) => {
      lastActivity=performance.now()
      if (!keep) path = []
      wake()
    },
    pick,
    (x, y) => {
      pose.yaw -= x * (mobile ? 0.0054 : 0.0042)
      pose.pitch = limit(pose.pitch - y * 0.004, -1.18, 0.87)
      needs = true
    },
    (n) => {
      pose.fov = limit(pose.fov + n * 0.021, 60, 70)
      needs = true
    },
  )
  function halt() {
    control.reset()
    vx = vz = distance = bob = 0
    wasWalking = false
    path = []
  }
  function interact(){
    if(blocked()||!world)return
    if(closest){open(closest);return}
    const box=canvas.getBoundingClientRect()
    pick(box.x+box.width/2,box.y+box.height/2,true)
  }
  async function freeLook(){
    try{
      if(!canvas.requestPointerLock)return false
      await canvas.requestPointerLock()
      return true
    }catch{return false}
  }
  function pick(x: number, y: number, center=false) {
    if (!world) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(((x - rect.left) * 2) / rect.width - 1, 1 - ((y - rect.top) * 2) / rect.height)
    ray.setFromCamera(pointer, cam)
    let nearest = Infinity,
      id = ''
    for (const h of world.b.hits) {
      if (!ray.ray.intersectBox(h.box, at)) continue
      const d = at.distanceToSquared(cam.position)
      if (d < nearest) {
        nearest = d
        id = h.id
      }
    }
    if(companion&&ray.ray.intersectBox(companion.box,at)&&at.distanceToSquared(cam.position)<nearest)id='bear17'
    if(center&&!id)return
    if (id) {
      open(id)
      return
    }
    if (!seated && ray.ray.intersectPlane(ground, at)) path = collision.route(pose, { x: at.x, z: at.z })
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h || (w === width && h === height)) return
    width = w
    height = h
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    if (!cameraMove && !seated) pose.fov = width < height ? 67 : 62
    ratio = 0
    redraw()
  }
  const observer = new ResizeObserver(resize)
  let settled=true
  let settleHandle=0
  function applyProfile() {
    const isDay = pending.day && !world?.hall
    const daylight=pending.rain?0.20:pending.light==='day'?1:isDay?0.64:0
    const lamp=pending.lamp
    finishes.lighting.fixture.value.set((lamp?.power??100)/100,((lamp?.kelvin??3500)-2600)/2800)
    finishes.lighting.grade.value.set(pending.high?1:0,daylight,pending.mood===1?1:0,pending.mood===2?1:0)
    const dpr=dprAt(settled,pending.effects.tv)
    const prof = q.profile(width, height, dpr, mobile, pending.high, pending.effects.tv,settled,pending.level)
    if(software&&pending.level!=='ultra'){
      prof.ratio=cpuRatio(prof.ratio,width,height,pending.level,settled)
      prof.shadow=false
    }
    if (prof.ratio !== ratio) {
      ratio = prof.ratio
      if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
        renderer.setDrawingBufferSize(width, height, ratio)
      }
      needs = true
    }
    if (world?.b.mirror) world.b.mirror.visible = prof.shadow && !limited
    const shadow = prof.shadow && !world?.hall && !limited
    if (sun.castShadow !== shadow) {
      sun.castShadow = renderer.shadowMap.enabled = shadow
      renderer.shadowMap.needsUpdate = shadow
      needs = true
    }
  }
  let displayStick: ReturnType<typeof lightstick> | undefined
  function replace(data: SceneData, again = false) {
    if (world) {
      displayStick?.root.removeFromParent()
      scene.remove(world.b.root)
      world.b.dispose()
      world = undefined
    }
    // Interrupting a cut with a preview or room update must not strand a half-transparent canvas.
    if (again && cameraMove?.cut && data.room === 'mine' && !data.effects.resting) canvas.style.opacity = '1'
    const wasSample = active?.sample
    world = decorate(data, finishes)
    active = data
    const { b, dims, hall } = world
    locator.layout(dims,b.obstacles,world.spots)
    scene.add(b.root)
    if (b.hits.some((h) => h.id === 'stick')) {
      displayStick ??= lightstick()
      displayStick.root.position.y = -baseY
      b.stand.add(displayStick.root)
    }
    const [x, z, yaw, pitch] = dims.eye
    collision = bounds(dims.width, dims.depth, b.obstacles)
    if (!again) {
      lastActivity=performance.now()
      canvas.style.opacity = '1'
      Object.assign(pose, { x, z, y: eyeHeight, yaw, pitch, fov: width < height ? 67 : 62 })
      if (data.room === 'gallery') Object.assign(pose, galleryPose(data.face))
      prior = cameraMove = undefined
      seated = false
      halt()
      closest = ''
      near('')
      entering = !reduced.matches
      travel = 0
    } else if (!seated && !cameraMove) collision.resolve(pose)
    if (
      data.room === 'mine' &&
      (data.sample || wasSample || (again && !data.effects.resting && (seated || cameraMove)))
    ) {
      seated = false
      prior = cameraMove = undefined
      halt()
      const bed = data.decor.layout.bed
      const bx = 0.43,
        bz = -1.85
      const target =
        data.sample === 'desk'
          ? deskView(data.decor.layout.desk, width / height, collision.resolve)
          : data.sample === 'bed'
            ? { x: bx, z: bz, yaw: Math.atan2(bx - bed.x, bz - bed.z), pitch: -0.34 }
            : data.sample === 'poster'
              ? { x: -1.26, z: -0.31, yaw: -1.45, pitch: 0.04 }
              : { x, z, yaw, pitch }
      Object.assign(pose, { ...target, y: eyeHeight, fov: width < height ? 67 : 62 })
      if (!data.sample) collision.resolve(pose)
    }
    arrange = again && data.room === 'mine' && !reduced.matches ? 0.51 : 0
    const day = data.day && !hall
    scene.background = new T.Color(day ? '#d9c4a7' : '#523c2c')
    renderer.toneMappingExposure = day ? 1.09 : 0.97
    fill.color.set(day ? '#f4f6ff' : '#f4e9db')
    fill.groundColor.set(day ? '#c1ab98' : '#ba8d70')
    fill.intensity = day ? 1.54 : 1.24
    sun.color.set(day ? '#fff6e4' : '#ffdbb4')
    sun.position.set(
      day ? (data.room === 'mine' ? -1.4 : -4.4) : 0.7,
      4.8,
      day ? (data.room === 'mine' ? 4.4 : 0.54) : 1.7,
    )
    sun.target.position.set(0, 0, -1)
    sun.intensity = day ? 1.88 : 1.27
    if (!hall) {
      if (data.light === 'dawn' || data.light === 'dusk') {
        const early = data.light === 'dawn'
        fill.color.set(early ? '#efe6dc' : '#e6d5cd')
        sun.color.set(early ? '#ffdda9' : '#ffb375')
        sun.position.y = early ? 2.75 : 2.15
        sun.intensity = early ? 1.52 : 1.63
        renderer.toneMappingExposure = early ? 1.015 : 1.03
      }
      if (data.rain) {
        sun.intensity *= day ? 0.57 : 0.91
        fill.color.lerp(new T.Color('#c6d3dd'), day ? 0.63 : 0.25)
      }
    }
    if (data.room === 'mine') {
      const tone = new T.Color('#ffb06d').lerp(new T.Color('#fffdfb'), (data.decor.kelvin - 2600) / 2800)
      fill.color.lerp(tone, 0.57)
      sun.color.lerp(tone, 0.63)
    }
    renderer.shadowMap.needsUpdate = true
    ambient.set(data.effects.tv ? data.effects.ambient : '#211b13')
    needs = true
  }
  function galleryPose(side: SceneData['face']) {
    const sideWall = side === 'portraits' || side === 'albums'
    const back = side === 'tours'
    const sign = side === 'portraits' ? -1 : 1
    const portrait = width < height
    const [x, z, yaw, pitch] = world!.dims.eye
    if (active.wing && side === 'front') {
      return {
        x: portrait ? -1.035 : -1.52,
        z: portrait ? 2.52 : 2.1,
        yaw: portrait ? -0.244 : -0.38,
        pitch: portrait ? -0.174 : -0.157,
      }
    }
    if (side === 'front') return { x, z: portrait ? z : 1.55, yaw, pitch }
    return {
      x: sideWall ? sign * (portrait ? 1.6 : -0.56) : 1.862,
      z: sideWall ? 0.52 : portrait ? 0.62 : 1.36,
      yaw: back ? Math.PI : (sign * Math.PI) / 2,
      pitch: -0.069,
    }
  }
  function wall(side: SceneData['face']) {
    if (!world || active.room !== 'gallery' || leaving) return
    halt()
    const to = { ...galleryPose(side), y: eyeHeight, fov: width < height ? 67 : 62 }
    // A short cut under an opaque fade avoids crossing the pedestal or a cabinet.
    cameraMove = { from: { ...pose }, to, t: 0, cut: true }
    redraw()
  }
  function inspect(part?: 'desk'|'signature'|'origin') {
    if (!world || leaving || seated || cameraMove) return
    if(active.theme && (part==='signature'||part==='origin')){
      halt()
      const back=part==='signature'
      const to={x:0,z:back?Math.min(.32,2.21-1.95/Math.min(1.25,width/height)):1.89,
        yaw:back?Math.PI:0,pitch:back?.012:-.162,y:eyeHeight,fov:width<height?67:61}
      collision.resolve(to)
      cameraMove={from:{...pose},to,t:0,cut:true}
      redraw()
      return
    }
    if (active.room !== 'mine' && active.room !== 'kitchen') return
    const target =
      active.room === 'mine' && part === 'desk'
        ? deskView(active.decor.layout.desk, width / height, collision.resolve)
        : active.room === 'mine'
        ? {
            x: 0.43,
            z: -1.85,
            yaw: Math.atan2(0.43 - active.decor.layout.bed.x, -1.85 - active.decor.layout.bed.z),
            pitch: -0.31,
          }
        : { x: 0.15, z: -0.437, yaw: -0.422, pitch: -0.38 }
    halt()
    cameraMove = {
      from: { ...pose },
      to: { ...target, y: eyeHeight, fov: width < height ? 67 : 61 },
      t: 0,
      cut: true,
    }
    redraw()
  }
  let readingSeat=false
  function beginMove() {
    if (!world || cameraMove) return
    const tv = active.room === 'lounge'
    const outside = active.room === 'balcony'
    const toTV = tv ? (pending.effects.tv||!!pending.effects.reading) : (outside || active.room === 'mine') && pending.effects.resting
    if (seated === toTV) return
    const perch: Pose = outside
      ? { x: -0.96, y: 1.16, z: 0.19, yaw: -0.34, pitch: -0.06, fov: 66 }
      : bedSeat(active.decor)
    if (toTV && !prior) prior = { ...pose }
    if(toTV)readingSeat=tv&&!!pending.effects.reading
    const sofa=pending.effects.reading?{...seat,y:1.13,pitch:-.31,fov:66}:seat
    const to = toTV ? (tv ? sofa : perch) : prior
    if (!to) return
    halt()
    seated = toTV
    cameraMove = {
      from: { ...pose },
      to: { ...to },
      t: 0,
      cut: !tv && Math.hypot(pose.x - to.x, pose.z - to.z) > 1.85,
    }
  }
  function sync(data: SceneData) {
    if (disposed) return
    pending = data
    host.dataset.rate=String(rateLimit())
    if (data.effects.blocked || data.effects.tv) {
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      halt()
    }
    if (keyOf(data) !== keyOf(active)) {
      if (!leaving) {
        travel = 0
        leaving = true
        entering = false
        halt()
      }
      const next = world?.b.doors.get(keyOf(data))
      if (hinge && hinge !== next) world?.b.swing(hinge, 0)
      hinge = next
      if (hinge) {
        // Open toward the visitor without swinging the leaf through the lens.
        const normal = hinge.userData.inward as T.Vector3
        const gap = (pose.x - hinge.position.x) * normal.x + (pose.z - hinge.position.z) * normal.z
        angle = Math.asin(limit((gap - 0.14) / 0.94, 0.068, 0.948))
      }
    } else {
      if (leaving) {
        if (hinge) world?.b.swing(hinge, 0)
        hinge = undefined
        leaving = false
        canvas.style.opacity = '1'
      }
      if (
        data.art !== active.art ||
        data.light !== active.light ||
        data.rain !== active.rain ||
        data.today !== active.today
      ) {
        try {
          replace(data, true)
        } catch {
          error()
          return
        }
      }
    }
    stats.hidden = !data.effects.debug
    updateProbe()
    redraw()
  }
  function updateMovement(dt: number) {
    if (!world || blocked() || seated) return false
    const { keys, stick } = control
    const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + stick.x
    const z = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + stick.z
    const len = Math.max(1, Math.hypot(x, z)),
      speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.92 : walkSpeed
    let dx = ((x * Math.cos(pose.yaw) + z * Math.sin(pose.yaw)) * speed) / len
    let dz = ((z * Math.cos(pose.yaw) - x * Math.sin(pose.yaw)) * speed) / len
    const wp = path[0]
    if (wp) {
      const a = wp.x - pose.x,
        b = wp.z - pose.z,
        d = Math.hypot(a, b)
      if (d < 0.07) path.shift()
      const f = Math.min(5, walkSpeed / Math.max(0.001, d))
      dx = a * f
      dz = b * f
    }
    const k = damp(dt, wp ? 18 : dx || dz ? 10 : 14)
    vx += (dx - vx) * k
    vz += (dz - vz) * k
    if (!wp && !dx && !dz && Math.hypot(vx, vz) < 0.009) {
      vx = vz = 0
    }
    if (!vx && !vz && !dx && !dz && !wp && !wasWalking) return false
    const ox = pose.x,
      oz = pose.z
    collision.move(pose, vx * dt, vz * dt)
    const moved = Math.hypot(pose.x - ox, pose.z - oz)
    if (moved < 0.00001 && dt > 0 && wp) path = []
    distance += moved
    const stride = speed > 2 ? 0.94 : 0.713
    if (distance > stride) {
      distance %= stride
      foot *= -1
      sound('step', 0.13 * foot, Math.abs(pose.x) < 1 && Math.abs(pose.z) < 1.26)
    }
    bob = reduced.matches ? 0 : Math.sin((Math.PI * distance) / stride) ** 2 * Math.min(0.003, moved * 0.16)
    wasWalking = !!(vx || vz || dx || dz || path.length)
    if (moved > 0.000001 || !wasWalking) needs = true
    if (!wp && (dx || dz))
      for (const s of world.spots) {
        if (!world.b.doors.has(s.id)) continue
        const xx = s.x - pose.x,
          zz = s.z - pose.z
        if (Math.hypot(xx, zz) < 0.325 && xx * dx + zz * dz > 0.18 && (!world.hall || suites.has(s.id))) {
          halt()
          open(s.id)
          break
        }
      }
    return wasWalking
  }
  function proximity() {
    if (!world) return
    let value = '',
      best = active.room === 'gallery' ? 1.7 : world.hall ? 1.19 : 1.35
    for (const s of world.spots) {
      if (s.id === 'delivery' && !active.exhibits.waiting) continue
      const dx = s.x - pose.x,
        dz = s.z - pose.z
      const d = Math.hypot(dx, dz)
      const front = (-Math.sin(pose.yaw) * dx - Math.cos(pose.yaw) * dz) / Math.max(d, 0.001)
      const score = d - 0.18 * front
      if (score < best && front > -0.07) {
        best = score
        value = s.id
      }
    }
    if (closest !== value) {
      closest = value
      near(value)
    }
  }
  // Sample the browser clock only while a tester has the HUD on in TV mode.
  // This never requests a WebGL draw or reads a cross-origin video frame.
  function tickUI(now: number) {
    if (disposed || document.hidden || stats.hidden || !pending.effects.tv) {
      probe = 0
      return
    }
    if (!uiStart) uiStart = now
    else uiFrames++
    const elapsed = now - uiStart
    if (elapsed >= 1000) {
      uiHz = Math.round((uiFrames * 1000) / elapsed)
      uiStart = now
      uiFrames = 0
      if (!raf) report(now, true)
    }
    probe = requestAnimationFrame(tickUI)
  }
  function updateProbe() {
    const enabled = pending.effects.tv && !document.hidden && !stats.hidden
    if (enabled && !probe) probe = requestAnimationFrame(tickUI)
    if (!enabled && probe) {
      cancelAnimationFrame(probe)
      probe = uiStart = uiFrames = uiHz = 0
    }
  }
  function report(now: number, idle = false) {
    if (stats.hidden || !world) return
    if (!idle && now - statTime < 260) return
    statTime = now
    const shadowBytes = sun.shadow.map ? sun.shadow.mapSize.x * sun.shadow.mapSize.y * 8 : 0
    const bytes = world.b.mat.bytes
    const hz = idle ? 'IDLE' : q.fps ? String(q.fps) + ' FPS' : '… FPS'
    stats.textContent =
      hz +
      '   /   ' +
      lastCalls +
      ' calls   /   ' +
      tri +
      ' tris\nDPR ' +
      ratio.toFixed(2) +
      ' ' +
      (bytes / 1048576).toFixed(2) +
      ' MiB T' +
      q.tier +
      '\n3D ' +
      readyMs +
      ' ms' +
      (uiHz ? ' UI ' + uiHz + ' Hz' : '')
    Object.assign(stats.dataset, {
      calls: lastCalls,
      readyMs,
      uiHz,
      triangles: tri,
      bytes,
      reflectionBytes: world.b.mirror?.visible ? 256 * 384 * 12 : 0,
      shadowBytes,
      mirror: world.b.mirror?.visible || false,
      ratio,
      quality: q.tier,
      x: pose.x.toFixed(3),
      y: pose.y.toFixed(3),
      z: pose.z.toFixed(3),
      yaw: pose.yaw.toFixed(3),
      pitch: pose.pitch.toFixed(3),
      room: keyOf(active),
      fps: idle ? 'idle' : q.fps,
      shadows: sun.castShadow,
      frames: renderer.info.render.frame,
    })
  }
  // No second animation loop. While the camera is idle, request a low-cost
  // traffic frame only for a visible window, never while watching TV.
  let roadTimer = 0
  const view = new T.Frustum(),
    clip = new T.Matrix4(),
    windowCenter = new T.Vector3()
  // Some official photos can be shown by the browser but cannot be read by
  // WebGL. Keep these as ordinary images outside the canvas and its captures.
  let journalImage:HTMLImageElement|undefined
  const screen187=new T.Matrix4(), paper187=new T.Matrix4()
  function placeJournal(){
    const url=active.room==='mine'&&!active.framed?active.exhibits.rotation:undefined
    if(!world||!url||!finishes.displayOnly187.has(url)){
      journalImage?.remove()
      journalImage=undefined
      return
    }
    const frame=world.b.hits.find(h=>h.id==='rotation')
    if(!frame)return
    if(!journalImage||journalImage.src!==url){
      journalImage?.remove()
      const el=new Image()
      el.className='hsPaper187'
      el.alt=''
      el.draggable=false
      el.decoding='async'
      el.referrerPolicy='no-referrer'
      el.onload=()=>{if(el===journalImage)redraw()}
      el.src=url
      journalImage=el
      canvas.after(el)
    }
    const el=journalImage
    clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    el.hidden=!el.naturalWidth||!view.setFromProjectionMatrix(clip).intersectsBox(frame.box)
    if(el.hidden)return
    // The 212×297 print occupies the 424×594 mm opening in studioRoom.
    const x=width/2,y=height/2
    paper187.makeScale(.002,-.002,1).setPosition(.161-.212,1.603+.297,.095-world.dims.depth/2)
    screen187.set(x,0,0,x, 0,-y,0,y, 0,0,1,0, 0,0,0,1).multiply(clip).multiply(paper187)
    el.style.transform='matrix3d('+screen187.elements.join(',')+')'
    el.style.opacity=canvas.style.opacity||'1'
  }
  function draw(now: number) {
    if (!world) return
    cam.position.set(pose.x, pose.y + bob, pose.z)
    const book=world.b
    if(book.promote && pending.high && !q.tier && !blocked() && book.readingPoint && book.readingPoint.distanceToSquared(cam.position)<2.25){
      if (book.promote()) book.promote=undefined
    }
    cam.rotation.set(pose.pitch, pose.yaw, 0)
    const angle =
      pose.fov + (entering ? Math.min(2, 70 - pose.fov) * (1 - ease(limit(travel / 0.42, 0, 1))) : 0)
    if (cam.fov !== angle) {
      cam.fov = angle
      cam.updateProjectionMatrix()
    }
    world.b.stand.visible = !pending.effects.held
    const watching = active.room === 'lounge' && seated && !leaving && !pending.effects.reading
    const settled = watching && !cameraMove && pending.effects.tv
    // Lens shift keeps the seated eye and the TV parallel. Reserve room below
    // or beside the bezel without touching the player or reading its pixels.
    const blend = active.room !== 'lounge' || readingSeat ? 0 : cameraMove
      ? (seated ? ease(cameraMove.t) : 1-ease(cameraMove.t))
      : watching ? 1 : 0
    if (blend && width && height) {
      const shot = tvFrame(width,height,pending.effects.tvRemote!==false,!!pending.effects.tvZoom)
      const distance=seat.z+world.dims.depth/2-tvGlass.inset
      alignTV(cam, width, height, shot, distance, blend)
    } else if(cam.view?.enabled) {
      cam.zoom=1
      cam.clearViewOffset()
    }
    world.b.display.visible = !settled
    host.toggleAttribute('data-tv-seated',settled)
    displayStick?.set(pending.effects.stickColor, 0.28, active.day ? 0.94 : 0.61)
    finishes.lighting.screen.value.copy(ambient).multiplyScalar(pending.effects.tv?1:0)
    world.b.mat.tint('tvLight', ambient)
    clearTimeout(roadTimer)
    if (!reduced.matches) {
      finishes.moveTraffic(now / 1000)
      if (pending.high && !limited && !q.tier && !blocked()) world.b.breeze(now / 1000)
    }
    renderer.info.autoReset = false
    renderer.info.reset()
    renderer.render(scene, cam)
    renderer.info.autoReset = true
    if(journalImage||finishes.displayOnly187.size)placeJournal()
    const glass = world.b.hits.find((h) => h.id === 'seoul')
    if (active.rain && !blocked())
      rainDistance(glass ? glass.box.getCenter(windowCenter).distanceTo(cam.position) : 10)
    if (
      glass &&
      !blocked() &&
      !reduced.matches &&
      !document.hidden &&
      glass.box.getCenter(windowCenter).distanceToSquared(cam.position) < 36
    ) {
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      if (view.setFromProjectionMatrix(clip).intersectsBox(glass.box)) {
        // Ambient street traffic alone never needs the movement frame rate.
        const delay=intervalForStreet(now-lastActivity,mobile,limited,q.tier,pending.high)
        if(delay)roadTimer=window.setTimeout(redraw,delay)
      }
    }
    locator.move(pose,!!pending.map17&&!pending.effects.blocked)
    lastCalls = renderer.info.render.calls
    tri = renderer.info.render.triangles
    if (!seated && !leaving && !cameraMove) proximity()
    else if (seated && closest) {
      closest = ''
      near('')
    }
    needs = false
    if (!host.dataset.ready) {
      readyMs = Math.round(performance.now() - startedAt)
      host.dataset.ready = 'true'
    }
    report(now)
  }
  function frame(now: number) {
    raf = 0
    if (disposed || !world || !width || !height || document.hidden) return
    try {
      if(!clock.due(now,rateLimit(),previous!==0)){wake();return}
      const elapsed = previous ? (now - previous) * 0.001 : 1 / 60
      const dt = limit(elapsed, 0, 0.125)
      previous = now
      let run = false
      if (leaving) {
        travel += elapsed
        const progress = reduced.matches ? 1 : limit(travel / (hinge ? 0.46 : 0.18), 0, 1)
        const moving = latch(progress)
        const t = hinge ? moving.angle : ease(progress)
        if (hinge) {
          world.b.swing(hinge, -t * angle, moving.press)
          renderer.shadowMap.needsUpdate = sun.castShadow
        }
        canvas.style.opacity = String(1 - t * t)
        needs = run = true
        if (t >= 1) {
          hinge = undefined
          leaving = false
          replace(pending)
          if (!entering) canvas.style.opacity = '1'
        }
      }
      if (entering) {
        travel += elapsed
        const t = ease(limit(travel / 0.42, 0, 1))
        canvas.style.opacity = String(0.13 + 0.87 * t)
        needs = run = true
        if (t === 1) entering = false
      }
      if (arrange > 0) {
        arrange = Math.max(0, arrange - elapsed)
        const offset = 0.028 * Math.sin(arrange * 15) * arrange
        world.b.pictures.position.y = world.b.privateLayer.position.y = offset
        needs = run = true
      }
      if (!leaving) {
        beginMove()
        if (cameraMove) {
          const m = cameraMove
          m.t = reduced.matches ? 1 : Math.min(1, m.t + elapsed / 0.73)
          if (m.cut) {
            canvas.style.opacity = String(Math.abs(1 - 2 * m.t))
            if (m.t >= 0.5) Object.assign(pose, m.to)
          } else Object.assign(pose, planPose(m.from, m.to, ease(m.t)))
          if (m.t === 1) {
            cameraMove = undefined
            if (!seated) prior = undefined
          }
          needs = run = true
        } else run = updateMovement(dt) || run
      }
      const walkingBear=pending.bear&&!pending.waitingElsewhere&&!pending.sample&&(pending.podong==='follow'||pending.podong==='stay')
      const here=keyOf(active)
      if(companion&&(!walkingBear||previousKey!==here)){dropCompanion();needs=true}
      if(walkingBear&&world){
        previousKey=here
        if(!companion){companion=makePodong(scene);needs=true}
        const following=pending.podong==='follow'
        if(lastPat!==pending.pat){companion.pet();lastPat=pending.pat}
        if(looked!==pending.lookAtBear&&following)companion.call()
        const moving=companion.draw(pose,collision,following,dt,reduced.matches,blocked()||seated||entering)
        if(looked!==pending.lookAtBear&&!blocked()&&!seated&&!entering){
          looked=pending.lookAtBear
          const dx=pose.x-companion.point.x,dz=pose.z-companion.point.z
          halt()
          cameraMove={from:{...pose},to:{...pose,yaw:Math.atan2(dx,dz),pitch:-Math.atan2(1.21,Math.max(.5,Math.hypot(dx,dz)))},t:0}
          needs=run=true
        }
        const state=moving?'moving':following?'follow':'stay'
        if(host.dataset.companion!==state)host.dataset.companion=state
        if(moving)needs=run=true
      }
      target.set(pending.effects.tv && seated ? pending.effects.ambient : '#211b13')
      if(seated&&pending.effects.tv)target.multiplyScalar(pending.day?0.9:1.24)
      if (
        Math.abs(ambient.r - target.r) + Math.abs(ambient.g - target.g) + Math.abs(ambient.b - target.b) >
        0.007
      ) {
        ambient.lerp(target, reduced.matches ? 1 : damp(dt, 8))
        needs = run = true
      }
      if (needs) {
        if (wasWalking || control.looking() || cameraMove || entering || leaving){
          lastActivity=now
          settled=false
          clearTimeout(settleHandle)
          settleHandle=window.setTimeout(()=>{
            if(disposed)return
            settled=true
            if(pending.high && !document.hidden)redraw()
          },320)
        }
        if (lastSample && (wasWalking || control.looking()) && !leaving && !entering)
          q.sample((now - lastSample) * 0.001,rateLimit())
        lastSample = wasWalking || control.looking() ? now : 0
        applyProfile()
        draw(now)
      } else lastSample = 0
      if (run) wake()
      else {
        previous = 0
        if (!control.looking()) {
          lastSample = 0
          q.reset()
        }
        if (!stats.hidden || control.looking()) {
          clearTimeout(idleTimer)
          idleTimer = window.setTimeout(() => {
            if (!raf && !disposed) {
              q.reset()
              lastSample = 0
              report(performance.now(), true)
            }
          }, 300)
        }
      }
    } catch {
      error()
    }
  }
  function countTime() {
    const now = performance.now(),
      tier = q.tier
    if (foreground) q.elapsed += Math.max(0, now - foreground) / 1000
    foreground = document.hidden ? 0 : now
    if (q.tier !== tier) {
      host.dataset.rate=String(rateLimit())
      redraw()
    }
  }
  const time = window.setInterval(countTime, 15000)
  function visibility() {
    updateProbe()
    countTime()
    halt()
    q.reset()
    previous = lastSample = 0
    if (document.hidden) {
      clearTimeout(roadTimer)
      clearTimeout(idleTimer)
      clearTimeout(settleHandle)
      settled=true
      cancelAnimationFrame(raf)
      raf = 0
    } else {lastActivity=performance.now();redraw()}
  }
  const photoLimit=Math.min(limited?1600:mobile?2560:3840,renderer.capabilities.maxTextureSize,renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE) as number)
  function capture(c: HTMLCanvasElement, settings: PhotoSettings) {
    if (!world || disposed) throw Error('Room not ready')
    // A quick tap on the photo zone may overtake a door transition.
    if (leaving) {
      hinge = undefined
      leaving = false
      replace(pending)
      entering = false
      canvas.style.opacity = '1'
      applyProfile()
      draw(performance.now())
    }
    const {privateLayer:layer,mirror}=world.b
    const visible=layer.visible, reflected=mirror?.visible
    const size=renderer.getSize(new T.Vector2()), dpr=renderer.getPixelRatio()
    const {w,h,fullW,fullH,left,top}=fitPhoto(canvas.width,canvas.height,settings,photoLimit)
    const shot=cam.clone()
    shot.setViewOffset(fullW,fullH,left,top,w,h)
    try {
      layer.visible=false
      if(mirror)mirror.visible=false
      renderer.setDrawingBufferSize(w,h,1)
      renderer.render(scene,shot)
      const gl=renderer.getContext()
      if(gl.isContextLost()||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('Insufficient photo buffer')
      c.width=w
      c.height=h
      c.getContext('2d')!.drawImage(canvas,0,0)
    } finally {
      layer.visible=visible
      if(mirror)mirror.visible=!!reflected
      renderer.setDrawingBufferSize(size.x,size.y,dpr)
      renderer.render(scene,cam)
      redraw()
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    delete initial.snapshot.capture
    delete initial.snapshot.limit
    delete host.dataset.ready
    delete host.dataset.rate
    host.removeAttribute('data-tv-seated')
    clearTimeout(settleHandle)
    clearInterval(time)
    clearTimeout(roadTimer)
    clearTimeout(idleTimer)
    cancelAnimationFrame(raf)
    cancelAnimationFrame(probe)
    observer.disconnect()
    dropCompanion()
    locator.dispose()
    journalImage?.remove()
    journalImage=undefined
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    control.dispose()
    document.removeEventListener('visibilitychange', visibility)
    canvas.removeEventListener('webglcontextlost', error)
    displayStick?.dispose()
    world?.b.dispose()
    finishes.dispose()
    world = undefined
    scene.clear()
    sun.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
    stats.remove()
  }
  function error() {
    dispose()
    fail()
  }
  try {
    initial.snapshot.capture = capture
    initial.snapshot.limit = photoLimit
    canvas.addEventListener('webglcontextlost', error)
    document.addEventListener('visibilitychange', visibility)
    observer.observe(host)
    resize()
    replace(initial)
    sync(initial)
    if(saved?.key===keyOf(initial)&&saved.pose&&!initial.sample&&!initial.effects.resting&&!initial.effects.tv){
      const fov=pose.fov
      Object.assign(pose,saved.pose)
      if(saved.landscape!==(width>=height))pose.fov=fov
      collision!.resolve(pose)
    }
    // Submit the first full frame before unrelated page hydration can delay the next rAF.
    cancelAnimationFrame(raf)
    raf = 0
    entering = false
    frame(performance.now())
    if (disposed) throw Error('HAUS first frame unavailable')
  } catch (e) {
    dispose()
    throw e
  }
  function checkpoint():RoomView{
    const last=seated?prior:cameraMove?.to??pose
    return {key:keyOf(active),pose:last?{...last}:undefined,elapsed:q.elapsed,scale:q.scale,landscape:width>=height}
  }
  return { sync, wall, inspect, dispose, interact,freeLook, checkpoint }
}
