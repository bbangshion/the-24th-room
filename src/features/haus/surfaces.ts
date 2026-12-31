import { RoomLight } from './roomLight'
import { aperture } from './sunroom'
import { droplets, panorama, traffic, lanePosition } from './skyline'
import { lightProbe, relief } from './daylight'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { limit, type Obstacle } from './motion'
export type Paint = CanvasRenderingContext2D
type Colour = T.ColorRepresentation
type Kind =
  | 'edition'
  | 'glass'
  | 'runner'
  | 'droplets'
  | 'seoul'
  | 'lane0'
  | 'lane1'
  | 'lime'
  | 'linen'
  | 'timber'
  | 'planks'
  | 'marble'
  | 'matte'
  | 'brass'
  | 'ink'
  | 'paper'
  | 'photo'
  | 'shade'
  | 'halo'
  | 'tvLight'
  | 'bulb'
  | 'wand'
type Options = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }
type Rect = [number, number, number, number]
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function plane(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  // These are upload sources, never composited DOM layers. Use CPU backing
  // so rasterising the paper atlas cannot stall WebGL's first shader query.
  return el.getContext('2d', { willReadFrequently: true })!
}

function grain(kind: string) {
  const rng = random(572),
    floor = kind === 'planks',
    wood = kind === 'timber' || floor
  const w = kind === 'marble' ? 256 : floor ? 512 : wood ? 256 : 128,
    h = kind === 'marble' ? 256 : floor ? 512 : 128,
    c = plane(w, h)
  const data = c.createImageData(w, h),
    pixels = data.data
  const levels = Array.from({ length: 32 }, () => rng() * 27)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const offset = (y * w + x) * 4
      let v = 244 + (rng() - 0.5) * (kind === 'linen' ? 30 : 15)
      if (kind === 'marble') {
        const u = (x * Math.PI) / 128,
          t = (y * Math.PI) / 128
        const drift =
          Math.sin(3 * t + 2 * u) * 0.19 + Math.sin(7 * u - 6 * t) * 0.068 + Math.cos(18 * t + 17 * u) * 0.03
        const band = Math.sin(t + u + drift + Math.sin(2 * t) * 0.86)
        v =
          239 +
          band * 4 -
          22 * Math.exp(-Math.abs(band) * 31) +
          5 * Math.sin(t + drift * 4) +
          (rng() - 0.5) * 8
        if (x === 0 || y === 0) v -= 63
        else if (x === 1 || y === 1) v += 9
      } else if (wood) {
        const bend = y + Math.sin(x * 0.02454 + y * 0.02) * 1.7 + Math.sin(x * 0.049 - y * 0.03) * 0.65
        v =
          239 +
          (rng() - 0.5) * 15 -
          4 * Math.sin(bend * 1.8) -
          4 * Math.sin(bend * 4.8) -
          4 * Math.sin(bend * 0.39)
        const grainLine=bend+Math.sin(bend*0.11 + Math.cos(x*0.049))*0.85
        v-=Math.pow(Math.abs(Math.sin(grainLine*.32)),12)*11 + 3*Math.sin(grainLine*0.18+x*0.025)
        if (floor) {
          const row = y >> 6,
            offsetX = (x + ((row * 137) % 512)) % 512,
            seam = offsetX % 256
          v -= levels[row * 2 + Math.floor(offsetX / 256)] * 0.84
          const ring = Math.hypot((seam - 116) * 0.28, (y % 64) - 32)
          if (row % 3 === 1 && ring < 25) v -= Math.exp(-ring * 0.12) * (37 + 16 * Math.sin(ring * 2))
          if (y % 64 === 0 || seam === 0) v *= 0.74
          if (y % 64 === 1 || seam === 1) v += 8
        }
      } else if (kind === 'linen') {
        const weave=(x + (y % 16 < 8 ? y : -y) + 128) % 4
        const warp=Math.sin(x * Math.PI / 2) * Math.cos(y * Math.PI / 4)
        const fold=Math.sin((x+.23*y)*.147+Math.cos(y*.15))*.5+.5
        v -= weave*5 + warp*9 + 11*Math.pow(fold,8)
      }
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = v
      pixels[offset + 3] = 255
    }
  c.putImageData(data, 0, 0)
  return c
}
function soft() {
  const c = plane(96, 96)
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [s, a] of [
    [0, 1],
    [0.38, 0.75],
    [0.69, 0.26],
    [0.91, 0.04],
    [1, 0],
  ])
    g.addColorStop(s, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  return c
}
// Pack labels into one page. The separate photo atlas is allocated only when needed.
class Page {
  x = 2
  y = 2
  line = 0
  readonly used: {x:number;y:number;w:number;h:number}[]=[]
  ctx: Paint
  constructor(
    public w: number,
    public h: number,
    public density=1,
  ) {
    this.ctx = plane(w*density, h*density)
    this.ctx.scale(density,density)
    this.ctx.imageSmoothingQuality='high' 
  }
  newRow() {
    this.x = 2
    this.y += this.line + 4
    this.line = 0
  }
  alloc(w: number, h: number) {
    if (this.x + w + 2 > this.w) {
      this.x = 2
      this.y += this.line + 4
      this.line = 0
    }
    let x=this.x,y=this.y
    if (h+2+y>this.h) {
      // Rows with a large portrait leave clear space under adjacent thumbnails.
      // Reuse a free rectangle, preserving the gutter and every existing UV.
      this.y=this.h
      const free = (u:number,v:number) => u+w+2<=this.w && v+h+2<=this.h &&
        this.used.every(r=>u>=r.x+r.w+4 || v>=r.y+r.h+4 || u+w+4<=r.x || v+h+4<=r.y)
      const lefts=[2,...this.used.map(r=>r.x+r.w+4)]
      for (const top of [2,...this.used.map(r=>r.y+r.h+4)]) {
        const left=lefts.find(u=>free(u,top))
        if (left!==undefined) { x=left; y=top; break }
      }
      if (h+2+y>this.h) throw Error('HAUS print atlas overflow ' + [this.w,this.h,x,y,w,h].join(','))
    } else {
      this.x+=w+4
      this.line=Math.max(h,this.line)
    }
    this.used.push({x,y,w,h})
    const rect: Rect = [(x + 0.5) / this.w, 1 - (y + h - 0.5) / this.h, (w - 1) / this.w, (h - 1) / this.h]
    return {
      rect,
      paint: (draw: (c: Paint, w: number, h: number) => void) => {
        const c = this.ctx
        c.save()
        c.translate(x, y)
        c.beginPath()
        c.rect(0, 0, w, h)
        c.clip()
        draw(c, w, h)
        c.restore()
      },
    }
  }
}
export class Surfaces {
  readonly lighting=new RoomLight()
  paper:Page
  photos?: Page
  edition?: Page
  private maps = new Map<string, T.CanvasTexture>()
  private mats = new Map<Kind, T.Material>()
  private loads = new Set<HTMLImageElement>()
  readonly displayOnly187 = new Set<string>()
  private flush = 0
  private uploadSheet() {
    clearTimeout(this.flush)
    this.flush = 0
    const print = this.maps.get('edition')
    if (print) print.needsUpdate = true
    const tex = this.maps.get('photo')
    if (tex) tex.needsUpdate = true
    this.redraw()
  }
  disposed = false
  bytes = 0
  constructor(
    public day: boolean,
    private redraw: () => void,
    private detail=1,
    private filtering=2
  ) {this.paper=new Page(1024,512,detail)}
  // Reuse the same grain, label sheet and shader programs across room changes.
  // Drop the previous photos entirely, without retaining private pixels on the GPU.
  private probe?: T.DataTexture
  private probeKey = ''
  light: import('./weather').Light = 'day'
  rain = false
  beginRoom(
    day: boolean,
    backWindow: boolean,
    light: import('./weather').Light,
    rain: boolean,
    gallery: boolean,
  ) {
    const key = String(day) + String(backWindow)
    if (key !== this.probeKey) {
      const next = lightProbe(day, backWindow)
      if (!this.probe) this.bytes += next.image.data.byteLength
      this.probe?.dispose()
      this.probe = next
      this.probeKey = key
      for (const m of this.mats.values()) if (m instanceof T.MeshStandardMaterial && m.envMap) m.envMap = next
    }
    if (this.light !== light || this.rain !== rain) {
      for (const k of ['seoul', 'lane0', 'lane1'] as const) {
        const tex = this.maps.get(k)
        if (tex) {
          this.bytes -= tex.image.width * tex.image.height * 4
          tex.dispose()
          this.maps.delete(k)
          this.mats.get(k)?.dispose()
          this.mats.delete(k)
        }
      }
    }
    this.light = light
    this.rain = rain
    this.day = day
    this.displayOnly187.clear()
    this.cancelLoads()
    for (const slot of ['photo', 'edition'] as const) {
      const photo = this.maps.get(slot)
      if (photo) {
        this.bytes -= photo.image.width * photo.image.height * 4
        photo.dispose()
        photo.image.width = photo.image.height = 1
        this.maps.delete(slot)
        this.mats.get(slot)?.dispose()
        this.mats.delete(slot)
      }
    }
    this.edition = this.photos = undefined
    if (!gallery && this.paper.h > 512) {
      const old = this.maps.get('paper')
      if (old) {
        this.bytes -= old.image.width * old.image.height * 4
        old.dispose()
        this.maps.delete('paper')
        this.mats.get('paper')?.dispose()
        this.mats.delete('paper')
      }
      this.paper = new Page(1024, 512,this.detail)
    }
    const p = this.paper
    p.x = p.y = 2
    p.line = 0
    p.used.length=0
    p.ctx.clearRect(0, 0, p.w, p.h)
    const tex = this.maps.get('paper')
    if (tex) tex.needsUpdate = true
  }
  private texture(kind: string, ctx: Paint, mip = true) {
    const stored = this.maps.get(kind)
    if (stored) return stored
    const map = new T.CanvasTexture(ctx.canvas)
    map.colorSpace = T.SRGBColorSpace
    if (mip) {
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = this.filtering
    } else {
      map.generateMipmaps = false
      map.minFilter = T.LinearFilter
    }
    this.maps.set(kind, map)
    let { width: w, height: h } = ctx.canvas
    for (;;) {
      this.bytes += w * h * 4
      if (!mip || (w === 1 && h === 1)) break
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
    }
    return map
  }
  carpet(make: () => Paint) {
    if (!this.maps.has('runner')) this.texture('runner', make())
  }
  moveTraffic(t: number) {
    const wet = this.maps.get('droplets')
    if (this.rain && wet) wet.offset.y = (t * 0.043) % 1
    for (const i of [0, 1]) {
      const map = this.maps.get('lane' + i)
      if (map) map.offset.x = -lanePosition(i, t)
    }
  }
  material(k: Kind) {
    const old = this.mats.get(k)
    if (old) return old
    let m: T.Material
    if (k === 'glass') {
      m = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .124,
        roughness:.18, metalness:.14, envMap:this.probe, envMapIntensity:.9, depthWrite:false })
    } else if (k === 'edition') {
      m = new T.MeshBasicMaterial({
        map: this.texture(k, this.edition!.ctx, false),
        vertexColors: true,
        toneMapped: false,
      })
    } else if (k === 'droplets') {
      const map = this.texture(k, droplets(), false)
      map.wrapT = T.RepeatWrapping
      m = new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true, depthWrite: false })
    } else if (k === 'seoul' || k === 'lane0' || k === 'lane1') {
      const road = k !== 'seoul'
      const map = this.texture(
        k,
        road ? traffic(this.day, k === 'lane0' ? 0 : 1) : panorama(this.day, this.light, this.rain),
        false,
      )
      if (road) map.wrapS = T.RepeatWrapping
      m = new T.MeshBasicMaterial({ map, toneMapped: false, transparent: road, depthWrite: !road })
    } else if (k === 'runner') {
      m = new T.MeshStandardMaterial({ map: this.maps.get('runner'), roughness: 0.99, vertexColors: true })
    } else if (k === 'shade' || k === 'halo' || k === 'tvLight') {
      const opacity = k === 'shade' ? 0.62 : k === 'halo' ? 0.42 : 0.26
      m = new T.MeshBasicMaterial({
        map: this.maps.get('soft') ?? this.texture('soft', soft(), false),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        opacity,
        blending: k === 'shade' ? T.NormalBlending : T.AdditiveBlending,
      })
    } else if (k === 'ink' || k === 'paper' || k === 'photo' || k === 'bulb' || k === 'wand') {
      const map =
        k === 'paper'
          ? this.texture(k, this.paper.ctx, false)
          : k === 'photo'
            ? this.texture(k, this.photos!.ctx, false)
            : null
      m = new T.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false })
    } else {
      const base = k === 'matte' || k === 'brass' ? null : grain(k)
      const map = base ? this.texture(k, base) : null
      const normalMap = base
        ? this.texture(
            k + '-relief',
            relief(base, k === 'linen' ? 0.015 : k === 'lime' ? 0.004 : k === 'timber' ? 0.007 : 0.0035),
          )
        : null
      if (normalMap) normalMap.colorSpace = T.NoColorSpace
      const polished = k === 'marble' || k === 'planks' || k === 'brass' || k === 'timber'
      m = new T.MeshStandardMaterial({
        map,
        normalMap,
        envMap: polished ? this.probe : null,
        envMapIntensity: k === 'brass' ? 1.1 : k === 'timber' ? 0.53 : 0.61,
        vertexColors: true,
        roughness: {
          planks: 0.38,
          marble: 0.33,
          lime: 0.96,
          linen: 0.929,
          timber: 0.46,
          matte: 0.83,
          brass: 0.34,
        }[k],
        metalness: k === 'brass' ? 0.44 : 0,
      })
    }
    if(m instanceof T.MeshStandardMaterial)this.lighting.install(m)
    this.mats.set(k, m)
    return m
  }
  tint(k: 'wand' | 'tvLight', color: T.Color) {
    const mat = this.mats.get(k) as T.MeshBasicMaterial | undefined
    if (mat) mat.color.copy(color)
  }
  largePage() {
    if (this.paper.h < 1024) {
      const tex = this.maps.get('paper')
      this.paper = new Page(1024, 1024,this.detail)
      if (tex) {
        this.bytes -= tex.image.width * tex.image.height * 4
        tex.dispose()
        this.maps.delete('paper')
        this.mats.get('paper')?.dispose()
        this.mats.delete('paper')
      }
    }
    this.photos ??= new Page(1024, 1024,this.detail)
  }
  printPhoto(url: string, w: number, h: number) {
    this.edition ??= new Page(1024, 1024,this.detail)
    return this.photo(url, w, h, false, this.edition)
  }
  portrait(url: string, backup: string, w: number, h: number) {
    return this.photo(url, w, h, false, undefined, backup)
  }
  photo(
    url: string,
    w: number,
    h: number,
    strip = false,
    destination?: Page,
    backup?: string,
    paint?: (c: Paint, w: number, h: number, im: HTMLImageElement) => void,
    onNear?: (upgrade: (url:string)=>boolean)=>void,
  ) {
    const page = destination ?? this.photos ?? (this.photos = new Page(768, 768,this.detail))
    const cell = page.alloc(w, h)
    cell.paint((c, W, H) => {
      c.fillStyle = '#c2ad91'
      c.fillRect(0, 0, W, H)
    })
    if (!url || url.startsWith('private:')) return cell.rect
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.decoding = 'async'
    this.loads.add(im)
    im.onerror = () => {
      if (backup && backup !== url) {
        im.src = backup
        backup = undefined
      } else {
        this.loads.delete(im)
        if (!this.disposed && url.startsWith('https://cdn.publishingkit.net/')) {
          this.displayOnly187.add(url)
          this.redraw()
        }
      }
    }
    im.onload = () => {
      this.loads.delete(im)
      if (this.disposed || !im.naturalWidth) return
      cell.paint((c, W, H) => {
        if (paint) return paint(c, W, H, im)
        const n = strip ? 4 : 1,
          b = H / n,
          ratio = Math.max(W / im.naturalWidth, b / im.naturalHeight)
        const sw = W / ratio,
          sh = b / ratio
        for (let j = 0; j < n; j++)
          c.drawImage(
            im,
            (im.naturalWidth - sw) / 2,
            (im.naturalHeight - sh) * 0.36,
            sw,
            sh,
            0,
            j * b,
            W,
            b - (strip ? 2 : 0),
          )
      })
      if (!this.loads.size || page.w < 1024) this.uploadSheet()
      else if (!this.flush) this.flush = window.setTimeout(() => this.uploadSheet(), 85)
    }
    im.src = url
    // Repaint the allocated cell in place only when a close view needs it.
    onNear?.((src)=>{
      if(this.disposed || !im.complete || !im.naturalWidth) return false
      this.loads.add(im)
      im.src=src
      return true
    })
    return cell.rect
  }
  private cancelLoads() {
    clearTimeout(this.flush)
    this.flush = 0
    for (const im of this.loads) {
      im.onload = im.onerror = null
      im.removeAttribute('src')
    }
    this.loads.clear()
  }
  dispose() {
    this.disposed = true
    this.cancelLoads()
    this.maps.forEach((tex) => {
      tex.dispose()
      tex.image.width = 1
      tex.image.height = 1
    })
    this.mats.forEach((mat) => mat.dispose())
    this.probe?.dispose()
    this.maps.clear()
    this.mats.clear()
  }
}
type Stream = { p: number[]; n: number[]; uv: number[]; rgb: number[]; faces: number[] }
type Modulate = (x: number, y: number, z: number) => number
const WHITE = '#ffffff'
// Bake transforms, UVs and per-vertex occlusion once. Each surface in a rigid batch
// is a single indexed draw. Object selection uses separate CPU boxes, never GPU IDs.
export class Batch {
  bindings?:T.InstancedMesh<T.BoxGeometry,T.MeshStandardMaterial>
  readingPoint?:T.Vector3
  promote?:()=>boolean
  private streams = new Map<T.Group, Map<Kind, Stream>>()
  private source = new Map<string, T.BufferGeometry>()
  private basis = new T.Matrix4()
  private group: T.Group
  mirror?: import('three/addons/objects/Reflector.js').Reflector
  readonly root = new T.Group()
  readonly privateLayer = new T.Group()
  readonly stand = new T.Group()
  readonly doors = new Map<string, T.Group>()
  readonly hits: { id: string; box: T.Box3 }[] = []
  readonly obstacles: Obstacle[] = []
  readonly pictures = new T.Group()
  readonly geometry: T.BufferGeometry[] = []
  readonly display = new T.Group()
  private curtains: { group: T.Group; dx: number; dz: number; side: number }[] = []
  curtain(side: number, draw: () => void) {
    const group = new T.Group()
    const dir = new T.Vector3(0, 0, 1).transformDirection(this.basis)
    this.root.add(group)
    this.curtains.push({ group, dx: dir.x, dz: dir.z, side })
    this.inGroup(group, draw)
  }
  breeze(t: number) {
    for (const { group, dx, dz, side } of this.curtains) {
      // Shear about the rail, keeping the top fastened and the hem above the sill reveal.
      const k = 0.004 * (1 + Math.sin(t * 1.15 + side) * 0.7 + Math.cos(t * 1.82 - side) * 0.3)
      group.matrixAutoUpdate = false
      group.matrix.set(1, -dx * k, 0, 2.33 * dx * k, 0, 1, 0, 0, 0, -dz * k, 1, 2.33 * dz * k, 0, 0, 0, 1)
      group.matrixWorldNeedsUpdate = true
    }
  }
  private streamsForBrass?: Stream
  private knob?: { start: number; end: number; axis: T.Vector3; pivot: T.Vector3 }
  handle(x: number, y: number, z: number, draw: () => void) {
    const start = this.streams.get(this.root)?.get('brass')?.p.length || 0
    draw()
    this.streamsForBrass = this.streams.get(this.root)!.get('brass')!
    this.knob = {
      start,
      end: this.streamsForBrass.p.length,
      axis: new T.Vector3(0, 0, 1).transformDirection(this.basis),
      pivot: new T.Vector3(x, y, z).applyMatrix4(this.basis),
    }
  }
  private leaves = new Map<T.Group, { stream: Stream; start: number; count: number }[]>()
  private attributes = new Map<Stream, { p: T.BufferAttribute; n: T.BufferAttribute }>()
  constructor(readonly mat: Surfaces) {
    this.group = this.root
    this.root.add(this.privateLayer, this.stand, this.pictures, this.display)
  }
  at(o: Options, draw: () => void) {
    const old = this.basis
    this.basis = old
      .clone()
      .multiply(
        new T.Matrix4()
          .makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'))
          .setPosition(o.x || 0, o.y || 0, o.z || 0),
      )
    draw()
    this.basis = old
  }
  inGroup(group: T.Group, draw: () => void) {
    const old = this.group
    this.group = group
    draw()
    this.group = old
  }
  pivot(id: string, x: number, z: number, draw: () => void) {
    const hinge = new T.Group()
    hinge.position.set(x, 0, z).applyMatrix4(this.basis)
    hinge.userData.inward = new T.Vector3(0, 0, 1).transformDirection(this.basis)
    this.root.add(hinge)
    this.doors.set(id, hinge)
    // Doors, including all 24 suite doors, share the static room batches.
    const runs = this.streams.get(this.root)!
    const starts = new Map([...runs].map(([k, g]) => [k, g.p.length]))
    this.knob = undefined
    draw()
    hinge.userData.knob = this.knob
    this.leaves.set(
      hinge,
      [...runs].flatMap(([k, stream]) => {
        const start = starts.get(k) ?? 0,
          count = stream.p.length - start
        return count ? [{ stream, start, count }] : []
      }),
    )
  }
  hit(id: string, x: number, y: number, z: number, w: number, h: number, d: number, solid = false) {
    const box = new T.Box3()
      .setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(w, h, d))
      .applyMatrix4(this.basis)
    if (id) this.hits.push({ id, box })
    if (solid)
      this.obstacles.push({
        x: (box.min.x + box.max.x) / 2,
        z: (box.min.z + box.max.z) / 2,
        w: box.max.x - box.min.x,
        d: box.max.z - box.min.z,
      })
  }
  swing(hinge: T.Group, angle: number, press = 0) {
    const slices = this.leaves.get(hinge)
    if (!slices) {
      hinge.rotation.y = angle
      return
    }
    const c = Math.cos(angle),
      s = Math.sin(angle),
      ox = hinge.position.x,
      oz = hinge.position.z
    const handle = hinge.userData.knob as typeof this.knob
    const v = new T.Vector3(),
      normal = new T.Vector3()
    for (const { stream, start, count } of slices) {
      const attrs = this.attributes.get(stream)!
      for (let i = start; i < start + count; i += 3) {
        v.fromArray(stream.p, i)
        normal.fromArray(stream.n, i)
        if (press && handle && stream === this.streamsForBrass && i >= handle.start && i < handle.end) {
          v.sub(handle.pivot).applyAxisAngle(handle.axis, press).add(handle.pivot)
          normal.applyAxisAngle(handle.axis, press)
        }
        const dx = v.x - ox,
          dz = v.z - oz
        attrs.p.setXYZ(i / 3, ox + c * dx + s * dz, v.y, oz - s * dx + c * dz)
        attrs.n.setXYZ(i / 3, c * normal.x + s * normal.z, normal.y, -s * normal.x + c * normal.z)
      }
      for (const a of [attrs.p, attrs.n]) {
        a.addUpdateRange(start, count)
        a.needsUpdate = true
      }
    }
  }
  shape(key: string, make: () => T.BufferGeometry) {
    let geo = this.source.get(key)
    if (!geo) this.source.set(key, (geo = make()))
    return geo
  }
  add(
    g: T.BufferGeometry,
    k: Kind,
    c: Colour,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    uv?: Rect,
    light?: Modulate,
  ) {
    let batch = this.streams.get(this.group)
    if (!batch) this.streams.set(this.group, (batch = new Map()))
    let stream = batch.get(k)
    if (!stream) batch.set(k, (stream = { p: [], n: [], uv: [], rgb: [], faces: [] }))
    const v = new T.Vector3(),
      normal = new T.Vector3()
    const m = this.basis.clone().multiply(new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z))
    const nm = new T.Matrix3().getNormalMatrix(m)
    const offset = stream.p.length / 3,
      { position, normal: n, uv: t } = g.attributes
    const col = new T.Color(c)
    const tiling =
      k === 'marble'
        ? 1.04
        : k === 'planks'
          ? 0.58
          : k === 'timber'
            ? 1.45
            : k === 'linen'
              ? 3.8
              : k === 'lime'
                ? 2.2
                : 0
    const vertical = k === 'timber' && h > w * 1.8
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m)
      normal.fromBufferAttribute(n, i).applyNormalMatrix(nm)
      const gain = light
        ? light(v.x, v.y, v.z)
        : tiling || k === 'matte' || k === 'brass'
          ? (0.72 + 0.28 * limit(v.y / 0.55, 0, 1)) * (0.86 + 0.14 * normal.y)
          : 1
      stream.p.push(v.x, v.y, v.z)
      stream.n.push(normal.x, normal.y, normal.z)
      stream.rgb.push(col.r * gain, col.g * gain, col.b * gain)
      let u = t.getX(i),
        b = t.getY(i)
      if (uv) {
        u = uv[0] + u * uv[2]
        b = uv[1] + b * uv[3]
      } else if (tiling) {
        const a = (Math.abs(n.getX(i)) > 0.7 ? d : w) * u,
          e = (Math.abs(n.getY(i)) > 0.7 ? d : h) * b
        u = (vertical ? e : a) * tiling + x * 0.36
        b = (vertical ? a : e) * tiling * (k === 'timber' ? 2 : 1) + z * 0.46
      }
      stream.uv.push(u, b)
    }
    const idx = g.index
    for (let i = 0; i < (idx?.count ?? position.count); i++)
      stream.faces.push(offset + (idx ? idx.getX(i) : i))
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Colour,
    k: Kind = 'matte',
    radius = 0,
  ) {
    if (radius) {
      const key = [w, h, d, radius].join()
      const geo = this.shape(key, () => new RoundedBoxGeometry(w, h, d, radius > 0.05 ? 2 : 1, radius))
      this.add(geo, k, c, x, y, z, 1, 1, 1)
    } else if (k === 'linen' && h < 0.035 && w > 1 && d > 1 && d < 6) {
      this.add(
        this.shape('carpet', () => new T.BoxGeometry(1, 1, 1, 34, 1, 26)),
        k,
        c,
        x,
        y,
        z,
        w,
        h,
        d,
      )
    } else
      this.add(
        this.shape('box', () => new T.BoxGeometry()),
        k,
        c,
        x,
        y,
        z,
        w,
        h,
        d,
      )
  }
  lathe(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: Colour,
    k: Kind = 'matte',
    top = 1,
    n = 18,
  ) {
    this.add(
      this.shape('c' + top + '-' + n, () => new T.CylinderGeometry(top, 1, 1, n)),
      k,
      c,
      x,
      y,
      z,
      r,
      h,
      r,
    )
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, c: Colour, k: Kind = 'matte') {
    this.add(
      this.shape('oval', () => new T.SphereGeometry(0.5, 12, 9)),
      k,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
    )
  }
  line(points: number[][], r: number, c: Colour, k: Kind = 'matte') {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const g = new T.TubeGeometry(path, Math.max(6, points.length * 3), r, 6, false)
    this.add(g, k, c, 0, 0, 0, 1, 1, 1)
    g.dispose()
  }
  face(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    k: Kind,
    c: Colour = WHITE,
    uv?: Rect,
    light?: Modulate,
  ) {
    const density = k === 'runner' || (k === 'planks' && h < 9) ? 11 : light ? 6 : 0
    const a = density ? Math.ceil(w * density) : 1,
      b = density ? Math.ceil(h * density) : 1
    this.add(
      this.shape('p' + a + ':' + b, () => new T.PlaneGeometry(1, 1, a, b)),
      k,
      c,
      x,
      y,
      z,
      w,
      h,
      1,
      uv,
      light,
    )
  }
  contact(x: number, z: number, w: number, d: number, y = 0.005) {
    this.at({ x, y, z, rx: -Math.PI / 2 }, () => this.face(0, 0, 0, w, d, 'shade', '#301b0d'))
  }
  print(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    pw: number,
    ph: number,
    draw: (c: Paint, w: number, h: number) => void,
  ) {
    const cell = this.mat.paper.alloc(pw, ph)
    cell.paint(draw)
    this.face(x, y, z, w, h, 'paper', this.mat.day ? '#fffaf1' : '#e9cfb2', cell.rect)
  }
  finish() {
    const opening = this.hits.find((h) => h.id === 'seoul')
    const spill = opening && aperture(opening.box, this.mat.light, this.mat.rain)
    const amber = this.mat.light === 'dusk' ? 1 : this.mat.light === 'dawn' ? 0.55 : 0

    for (const [group, materials] of this.streams)
      for (const [k, s] of materials) {
        // Bake contact occlusion into the floor vertices once, including low-quality mode.
        if (k === 'planks' || k === 'marble')
          for (let i = 0; i < s.p.length; i += 3) {
            let distance = 1
            for (const o of this.obstacles) {
              const dx = Math.max(0, Math.abs(s.p[i] - o.x) - o.w * 0.5),
                dz = Math.max(0, Math.abs(s.p[i + 2] - o.z) - o.d * 0.5)
              distance = Math.min(distance, dx * dx + dz * dz)
            }
            const shade = 1 - 0.59 * Math.exp(-distance * 24)
            for (let j = i; j < i + 3; j++) s.rgb[j] *= shade
          }
        if (spill && ['planks', 'marble', 'linen', 'runner', 'lime', 'timber'].includes(k)) {
          for (let i = 0; i < s.p.length; i += 3) {
            const v = spill(s.p[i], s.p[i + 1], s.p[i + 2], s.n[i + 1])
            if (!v) continue
            s.rgb[i] *= 1 + v * (1 + 0.42 * amber)
            s.rgb[i + 1] *= 1 + v * (0.98 - 0.23 * amber)
            s.rgb[i + 2] *= 1 + v * (0.96 - 0.51 * amber)
          }
        }
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3))
        g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3))
        g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
        g.setAttribute('color', new T.Float32BufferAttribute(s.rgb, 3))
        if (this.leaves.size && [...this.leaves.values()].some((runs) => runs.some((r) => r.stream === s)))
          this.attributes.set(s, {
            p: g.attributes.position as T.BufferAttribute,
            n: g.attributes.normal as T.BufferAttribute,
          })
        g.setIndex(s.faces)
        g.computeBoundingSphere()
        const mesh = new T.Mesh(g, this.mat.material(k))
        mesh.castShadow = ['timber', 'matte', 'linen', 'brass'].includes(k)
        mesh.receiveShadow =
          mesh.castShadow || k === 'runner' || k === 'planks' || k === 'marble' || k === 'lime'
        mesh.frustumCulled = true
        mesh.matrixAutoUpdate = false
        group.add(mesh)
        this.geometry.push(g)
      }
    this.streams.clear()
    this.source.forEach((g) => g.dispose())
    this.source.clear()
  }
  dispose() {
    this.bindings?.geometry.dispose()
    this.bindings?.material.dispose()
    this.bindings?.dispose()
    this.promote=undefined
    this.mirror?.dispose()
    this.geometry.forEach((g) => g.dispose())
    this.source.forEach((g) => g.dispose())
    this.attributes.clear()
    this.curtains.length = 0
    this.streamsForBrass = undefined
    this.leaves.clear()
    this.root.clear()
  }
}
// An indirect fill gradient at the joints and a local pool below each fixture.
export function bounce(w: number, d: number, day: boolean, fixtures: number[][], hall: boolean): Modulate {
  return (x, y, z) => {
    const shortest = Math.min(w - Math.abs(x), d - Math.abs(z))
    const vertical = y > 0.002 && y < 2.577
    const edge = vertical
      ? Math.min(y, 2.58 - y, Math.abs(x) > w - 0.001 ? d - Math.abs(z) : w - Math.abs(x))
      : shortest
    let v = (1 - 0.57 * Math.exp(-Math.max(0, edge) * 6.4)) * (day ? 0.97 : 0.69)
    if (day && !hall) v += 0.14
    for (const [fx, fy, fz, gain] of fixtures) {
      const r = (x - fx) ** 2 + ((y - fy) * 0.87) ** 2 + (z - fz) ** 2
      if (r < 3.6) v += gain * (day ? 0.54 : 1) * Math.exp(-r * 2.2)
    }
    return v
  }
}
