import { limit } from './motion'
// Foreground time is a conservative heat proxy. Browsers expose no reliable SoC sensor.
export type Level17='eco'|'balanced'|'sharp'|'ultra'
export class Quality {
  elapsed = 0
  scale = 1
  fps = 0
  private good = 0
  private frames = 0
  private seconds = 0
  private cooldown = 0
  private slow = 0
  get tier() {
    return this.elapsed >= 1800 ? 3 : this.elapsed >= 1080 ? 2 : this.elapsed >= 480 ? 1 : 0
  }
  reset() {
    this.frames = this.seconds = this.good = this.slow = this.fps = 0
  }
  sample(dt: number, target = 60) {
    if (dt <= 0 || dt > 0.45) {
      this.reset()
      return
    }
    this.frames++
    this.seconds += dt
    if (this.seconds < 0.85) return
    const fps = this.frames / this.seconds
    this.fps = Math.round(fps)
    this.seconds = this.frames = 0
    const hz=fps*60/Math.min(60,Math.max(30,target))
    this.good = hz > 56 ? this.good + 1 : 0
    this.slow = hz < 49 ? this.slow + 1 : 0
    if (this.cooldown > 0) {
      this.cooldown--
      return
    }
    if (hz < 34 || this.slow >= 2) {
      this.scale = Math.max(0.45, this.scale * (hz < 34 ? 0.78 : 0.9))
      this.cooldown = 1
      this.slow = 0
    } else if (this.good >= 5) {
      this.scale = Math.min(1, this.scale + 0.055)
      this.cooldown = 2
      this.good = 0
    }
  }
  profile(w: number, h: number, dpr: number, mobile: boolean, high: boolean, tv: boolean, settled = false,level?:Level17) {
    const tier = this.tier
    const restful = settled && high && !tv
    const desktop=mobile||tv?undefined:level
    const budget = desktop==='ultra'?(restful?6200000:4300000):desktop==='balanced'?(restful?2450000:1650000):!high
      ? tv
        ? 610000
        : 825000
      : tv
        ? 1280000
        : mobile
          ? restful
            ? 2160000
            : 1560000
          : restful
            ? 3960000
            : 3020000
    const max = Math.min(
      dpr || 1,
      desktop==='balanced'?1.25:high ? (restful ? 2.5 : 2) : 1.05,
      Math.sqrt(budget / Math.max(1, w * h)),
      tv ? (high ? 1.75 : 1) : 2.5,
    )
    // Recover detail at rest without a continuous high-rate render loop.
    const fraction = restful
      ? [1, 1, 0.94, 0.86][tier]
      : this.scale * (high ? [1, 0.96, 0.9, 0.83] : [1, 0.9, 0.78, 0.66])[tier]
    // A 1x laptop display needs headroom below its native pixel ratio while moving.
    const floor = !high ? 0.56 : mobile || tv || restful ? 1 : desktop==='ultra' ? 0.8 : desktop==='balanced' ? 0.58 : 0.68
    const ratio = Math.min(max, Math.max(floor, Math.floor(10 * max * fraction) / 10))
    return { ratio: limit(ratio, 0.1, 2.5), shadow: high && !tv && (desktop!=='balanced'||settled) && tier === 0 && this.scale > 0.82 }
  }
}

// A browser can expose WebGL through a CPU rasterizer when acceleration is
// disabled. Keep the device string local and discard it immediately.
export function softwareRasterizer(gl:WebGLRenderingContext|WebGL2RenderingContext){
  try{
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return /swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(
      gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)||'')
  }catch{return false}
}
export function cpuRatio(ratio:number,w:number,h:number,level:Level17|undefined,still:boolean){
  if(level==='ultra')return ratio
  const pixels=level==='eco'?300000:still?(level==='balanced'?480000:700000):365000
  return Math.min(ratio,Math.sqrt(pixels/Math.max(1,w*h)))
}
