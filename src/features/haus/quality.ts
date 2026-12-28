import { limit } from './motion'
// Foreground time is a conservative heat proxy. Browsers expose no reliable SoC sensor.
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
  sample(dt: number) {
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
    this.good = fps > 56 ? this.good + 1 : 0
    this.slow = fps < 49 ? this.slow + 1 : 0
    if (this.cooldown > 0) {
      this.cooldown--
      return
    }
    if (fps < 34 || this.slow >= 2) {
      this.scale = Math.max(0.45, this.scale * (fps < 34 ? 0.78 : 0.9))
      this.cooldown = 1
      this.slow = 0
    } else if (this.good >= 5) {
      this.scale = Math.min(1, this.scale + 0.055)
      this.cooldown = 2
      this.good = 0
    }
  }
  profile(w: number, h: number, dpr: number, mobile: boolean, high: boolean, tv: boolean) {
    const tier = this.tier
    const budget = tv ? 610000 : !high ? 825000 : mobile ? 1500000 : 2750000
    const max = Math.min(
      dpr || 1,
      high ? (mobile ? 1.5 : 2) : 1.05,
      Math.sqrt(budget / Math.max(1, w * h)),
      tv ? 1 : 2,
    )
    const ratio = Math.min(
      max,
      Math.max(0.56, Math.floor(20 * max * this.scale * [1, 0.9, 0.78, 0.66][tier]) / 20),
    )
    return { ratio: limit(ratio, 0.35, 2), shadow: high && !tv && tier === 0 && this.scale > 0.82 }
  }
}
