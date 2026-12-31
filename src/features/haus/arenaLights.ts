import * as T from 'three'
import { led } from './stageScreen'
import type { StageOptions, LightCue } from './arenaSeats'

// Single sign atlas for all displays, with a separate white channel for the reveal.
// Draw the angular tour lettering as strokes, independent of the OS font fallback.
function titleCard() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 576
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 2
  function paint(title: string) {
    ctx.clearRect(0, 0, 1024, 576)
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.save()
    ctx.translate(153, 248)
    ctx.scale(0.94, 0.93)
    ctx.transform(1, 0, -0.14, 1, 0, 0)
    ctx.lineWidth = 20
    ctx.lineCap = 'square'
    ctx.lineJoin = 'bevel'
    for (const d of [
      'M12 76L64 10 L115 76 M47 53H102',
      'M128 77V10L212 78V10',
      'M232 11H293Q318 12 318 43Q318 76 290 76H232Z',
      'M341 10V76H425',
      'M534 10H442V76H533M442 43H512',
      'M646 10H562Q538 10 558 29L627 60Q649 76 629 76H548',
      'M750 10H669Q645 10 666 29L735 60Q757 76 737 76H658',
    ])
      ctx.stroke(new Path2D(d))
    ctx.restore()
    ctx.font = '700 24px Arial,sans-serif'
    ctx.fillText('2026  tripleS  WORLD TOUR', 512, 213)
    ctx.font = '800 31px Arial,sans-serif'
    ctx.fillText(title || 'IN SEOUL', 512, 377, 860)
    map.needsUpdate = true
  }
  paint('')
  return { map, paint }
}

// Lighting desk presets. Tints are art direction from the public Day 1/2
// preview stills. None of these intervals purport to be the concert's cue sheet.
function scenePalette(title: string) {
  if (/Baby Flower/.test(title)) return [0x213bff, 0xb92f43, 0xf9793c]
  if (/Bionic|Girls' Capitalism|CHEER UP/.test(title)) return [0x216fff, 0x399ebf, 0xa6bdff]
  if (/Diablo|Psycho/.test(title)) return [0xd0111c, 0x880538, 0xff3737]
  if (/Lit Pop|추리소설|Rising|Mr.Mr./.test(title)) return [0x6d3ebf, 0x6d53ee, 0xe08dbb]
  if (/Choom|Myself|World Wild|복합성|Sad Girls/.test(title)) return [0xeb6099, 0x9744b3, 0x80aaff]
  if (/Non Scale|깨어|Hit The Floor/.test(title)) return [0x265347, 0x457c8d, 0x2778a2]
  if (/Love2Love|Dream Drip|Girls Never|누난/.test(title)) return [0xfad3a3, 0x788ba5, 0x98caff]
  if (/멘트|Ending|Midnight|엔딩|포토타임/.test(title)) return [0x2763ff, 0x3c62bb, 0x719fff]
  return [0x113bff, 0x194aba, 0x6375ef]
}

const planeVertex = `
 varying vec2 coord;
 void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const lightFragment = `
 varying vec2 coord;
 uniform float base, live, flash, time, beat, energy, wash;
 uniform vec3 hue;
 uniform sampler2D card;
 uniform float wing;
 void main(){
  vec2 p=coord-.5;
  float r=length(p*vec2(1.35,.94));
  float a=atan(p.y,p.x);
  float strand=r+.075*sin(a*3.+time*.3)+.028*sin(a*6.-time*.44);
  float cloud=.5+.5*sin(19.*strand+1.8*sin(7.*p.y-time*.15));
  float fold=pow(.5+.5*cos(33.*strand+time*.48),3.);
  vec3 blue=mix(vec3(.005,.026,.32),vec3(.0,.19,1.),smoothstep(-.25,.7,-p.x+.43*p.y+cloud*.27));
  blue+=vec3(.005,.28,.63)*smoothstep(.27,.65,r)*(cloud*.7+fold*.35);
  blue=mix(blue,hue*(.32+.61*cloud+.19*fold),wash);
  float logo=texture2D(card,coord).a;
  vec3 c=mix(blue,vec3(1.),logo)*base;
  if (wing>.5) {
    vec2 pos=p+vec2(.12*sin(time*.19),0.);
    float fan=.5+.5*cos(12.*length(pos)+time*1.5+2.*sin(a*4.+time*.6));
    c+=live*mix(hue*(.23+.6*fan+.34*fold*beat)*energy,vec3(.98),logo);
  } else {
    vec2 uv=p*2.6+.5;
    float pin=texture2D(card,clamp(uv,0.,1.)).a*step(.42,uv.y)*step(uv.y,.58);
    c+=flash*(vec3(1.65)*pin+vec3(.09,.16,.58)*exp(-r*6.)+vec3(.44,.51,1.)*exp(-24.*abs(p.y)-4.*r));
  }
  gl_FragColor=vec4(c,1.);
 }`

// One copy of the user's on-device video, one GPU texture shared by both wings.
// The cross-origin YouTube player is never inspected, copied or covered.
export function arenaLights(scene: T.Scene, localVideo: () => HTMLVideoElement | null) {
  const card = titleCard()
  const hue = new T.Color(0.025, 0.21, 1)
  const uniforms = {
    base: { value: 1 },
    wash: {value:0},
    live: { value: 0 },
    flash: { value: 0 },
    time: { value: 0 },
    beat: { value: 0 },
    hue: { value: hue },
    energy: { value: 1 },
    card: { value: card.map },
  }
  function display(wing: number) {
    return new T.ShaderMaterial({
      uniforms: { ...uniforms, wing: { value: wing } },
      vertexShader: planeVertex,
      fragmentShader: lightFragment,
    })
  }
  const main = display(0),
    wings = display(1)
  const frame = new T.Mesh(new T.PlaneGeometry(led.width, led.height), main)
  frame.position.set(led.x, led.y, led.z)
  scene.add(frame)
  const side = [-1, 1].map((sign) => {
    const m = new T.Mesh<T.PlaneGeometry, T.Material>(new T.PlaneGeometry(8.4, 4.725), wings)
    m.rotation.y = -sign * 0.15
    m.position.set(11.97 * sign, 5.97, -15.11)
    scene.add(m)
    return m
  })

  // The dome's radial bays and narrow ribs share a single unlit backdrop.
  const canopy = new T.Mesh(
    new T.SphereGeometry(32.3, 72, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      vertexShader: `varying vec3 pt;void main(){pt=position/32.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
   varying vec3 pt;uniform vec3 hue;uniform float base,live,energy,time,beat,flash;
   void main(){
    float angle=atan(pt.z,pt.x);
    float rib=abs(fract(angle*7.63944)-.5);
    float slab=abs(fract(pt.y*26.)-.5);
    float field=(.3+.7*pow(.5+.5*cos(6.*angle-pt.y*3.+.9),2.))*(1.-.55*pt.y);
    float metal=(.74+.26*smoothstep(.01,.15,rib))*(.7+.3*smoothstep(.004,.035,slab));
    vec3 c=(vec3(.149,.161,.244)+vec3(.047,.10,.58)*field)*base;
    c+=hue*energy*live*(.12+field*(.27+.10*beat));
    c+=flash*vec3(.002,.006,.014);
    gl_FragColor=vec4(metal*c,1.);
   }`,
    }),
  )
  canopy.position.y = 10.45
  canopy.scale.y = 13.8 / 32.3
  scene.add(canopy)

  // Soft specular lobe on the vinyl dance floor and a faint seam at each riser.
  const floor = new T.ShaderMaterial({
    uniforms,
    vertexShader: planeVertex,
    fragmentShader: `
   varying vec2 coord;
   uniform float base,live,time,beat,energy,flash;uniform vec3 hue;
   void main(){
     vec2 p=coord-.5;
     float spec=exp(-dot((p-vec2(.19,.17))*vec2(3.5,2.1),(p-vec2(.19,.17))*vec2(3.5,2.1)));
     float spill=exp(-length((p+vec2(.36,-.46))*vec2(3.,1.7)));
     float joint=step(.992,max(fract(coord.x*4.),fract(coord.y*4.)));
     float wave=.5+.5*cos(time*.94+coord.x*5.+coord.y);
     vec3 c=(vec3(.092,.108,.23)+vec3(.414,.358,.36)*spec+vec3(.076,.218,.77)*spill)*base;
     c+=live*(vec3(.04)+energy*hue*(.17+.33*spec+.28*wave)+vec3(.19,.20,.23)*spec*beat);
     c+=flash*(vec3(.02,.029,.062)+vec3(.035,.026,.044)*spec);
     gl_FragColor=vec4(c*(1.-.19*joint),1.);
   }`,
  })
  function polish(y: number, z: number, w: number, d: number, tilt = 0) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), floor)
    m.rotation.x = -Math.PI / 2 + tilt
    m.position.set(0, y + 0.007, z)
    scene.add(m)
  }
  polish(1.1, -2, 8.6, 8.6)
  polish(1.7, -14.74, 32.5, 6.18)
  polish(1.4, -8.975, 3.46, Math.hypot(5.35, 0.6), Math.atan2(0.6, 5.35))

  // Two tapered light ribbons from the opening mark, with camera-facing edges.
  const laser = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
   varying vec2 coord;
   void main(){
    coord=uv;
    vec3 origin=vec3(.0,6.4,-15.8);
    vec3 end=vec3(26.,11.+2.45*position.z,3.);
    vec4 a=modelViewMatrix*vec4(origin,1.);
    vec4 b=modelViewMatrix*vec4(end,1.);
    vec2 d=normalize(b.xy*a.z-a.xy*b.z);
    vec4 p=mix(a,b,uv.x);
    p.xy+=vec2(-d.y,d.x)*(uv.y-.5)*mix(.78,1.75,uv.x);
    gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `
   varying vec2 coord;uniform float flash;
   void main(){
    float d=abs(coord.y-.5);
    float ray=1.-smoothstep(.017,.092,d)+.39*exp(-8.*d);
    gl_FragColor=vec4(vec3(.20,.38,1.)+vec3(.6,.62,.33)*exp(-coord.x*15.),max(ray,0.)*flash);
   }`,
  })
  const quad = new T.PlaneGeometry(1, 1)
  const vertices = quad.getAttribute('position')
  const beams = [0, 1].map((i) => {
    const g = quad.clone()
    for (let k = 0; k < vertices.count; k++) g.attributes.position.setZ(k, i)
    const m = new T.Mesh(g, laser)
    m.frustumCulled = false
    scene.add(m)
    return m
  })
  quad.dispose()
  const tints={amber:new T.Color('#ffab63'),violet:new T.Color('#b090ff'),calm:new T.Color('#91b5df')}
  const ambient=new T.Color()
  const target = new T.Color(),
    sample = document.createElement('canvas')
  sample.width = 8
  sample.height = 4
  let sensor: CanvasRenderingContext2D | null = null
  let feed: T.VideoTexture | undefined, relay: T.MeshBasicMaterial | undefined
  let previous = '',
    last = -1,
    level = 1,
    score = scenePalette('')
  function release() {
    for (const m of side) {
      m.material = wings
      m.scale.set(1, 1, 1)
    }
    feed?.dispose()
    relay?.dispose()
    feed = undefined
    relay = undefined
    last = -1
  }
  function frameLight(o: StageOptions, c: LightCue, dt: number, reduced: boolean) {
    const text = o.media && !o.local ? o.number + '   /   ' + o.label : ''
    if (text !== previous) {
      card.paint(text)
      previous = text
      last = -1
      score = scenePalette(text)
    }
    const source = o.local ? localVideo() : null
    if (feed && feed.image !== source) release()
    if (source && source.readyState >= 2 && source.videoHeight) {
      const first = !feed
      if (!feed) {
        feed = new T.VideoTexture(source)
        feed.colorSpace = T.SRGBColorSpace
        feed.needsUpdate = true
        relay = new T.MeshBasicMaterial({ map: feed, toneMapped: false, fog: false })
        for (const m of side) m.material = relay
        last = -1
      }
      const aspect = source.videoWidth / source.videoHeight / (16 / 9)
      for (const m of side) m.scale.set(Math.min(1, aspect), Math.min(1, 1 / aspect), 1)
      if (Math.abs(last - source.currentTime) > 0.19) {
        last = source.currentTime
        if (source.paused && feed) feed.needsUpdate = true
        sensor ??= sample.getContext('2d', { willReadFrequently: true })
        if (sensor)
          try {
            sensor.drawImage(source, 0, 0, 8, 4)
            const pixels = sensor.getImageData(0, 0, 8, 4).data
            let r = 0,
              g = 0,
              b = 0
            for (let j = 0; j < pixels.length; j += 4) {
              r += pixels[j]
              g += pixels[j + 1]
              b += pixels[j + 2]
            }
            const peak = Math.max(1, r, g, b)
            level = Math.min(1.3, 0.09 + peak / 4450)
            target.setRGB(r / peak, g / peak, b / peak)
            if (first) {
              hue.copy(target)
              uniforms.energy.value = level
            }
          } catch {
            target.setRGB(0.13, 0.32, 1)
            level = 0.62
          }
      }
    } else {
      // Authored cues for the hosted player. These follow the player clock on
      // pause and seek. They are not claimed to be video pixel measurements.
      const t = c.time
      const palette = score
      target.setHex(palette[Math.floor(t / 9) % 3], T.LinearSRGBColorSpace)
      level = o.playing ? 0.78 + 0.14 * Math.sin(t * 1.06) + 0.08 * c.pulse : 0.48
    }
    const f = reduced ? 1 : 1 - Math.exp(-dt * 7.1)
    const tone=o.tone||'show'
    uniforms.wash.value=tone==='show'?0:.86
    ambient.copy(target)
    if(tone!=='show')ambient.lerp(tints[tone],tone==='calm'?1:.81)
    hue.lerp(ambient, f)
    const energy=tone==='calm'?.56:level
    uniforms.energy.value += (energy - uniforms.energy.value) * f
    uniforms.base.value = c.wait
    uniforms.flash.value = c.rise
    uniforms.live.value = c.ignite
    uniforms.beat.value = c.pulse
    uniforms.time.value = c.time
    for (const m of beams) m.visible = c.rise > 0.001
  }
  return {
    frame: frameLight,
    uniforms,
    dispose() {
      release()
      wings.dispose()
      card.map.dispose()
    },
  }
}
