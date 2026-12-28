// Short, non-musical Foley. No downloads, decoding or AudioContext before a gesture.
const key = 'wav15.haus.foley'
let ctx: AudioContext | undefined,
  noise: AudioBuffer | undefined,
  bus: GainNode | undefined,
  enabled = false
try {
  enabled = localStorage.getItem(key) === 'on'
} catch {
  /* optional storage */
}
export function isAudible() {
  return enabled
}
export function unlock() {
  if (!enabled) return
  try {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      bus = ctx.createGain()
      bus.gain.value = 0.72
      bus.connect(ctx.destination)
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.68), ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch {
    /* Silent operation on unsupported devices. */
  }
}
export function stopSound() {
  if (ctx) {
    const previous = ctx
    void previous.close().catch(() => {})
  }
  bus = undefined
  noise = undefined
  ctx = undefined
}
export function soundPreference(value: boolean) {
  enabled = value
  try {
    localStorage.setItem(key, value ? 'on' : 'off')
  } catch {
    /* session only */
  }
  if (value) {
    unlock()
    sound('switch')
  } else stopSound()
}
type Cue = 'door' | 'step' | 'switch' | 'stick' | 'tear' | 'rustle' | 'channel' | 'frame' | 'box'
export function sound(cue: Cue, side = 0, soft = false) {
  const ac = ctx,
    src = noise,
    main = bus
  if (!enabled || !ac || !src || !main || ac.state === 'closed' || document.hidden) return
  const offset = ac.currentTime
  function layer(delay: number, length: number, freq: number, gain: number, band = 1, end = freq) {
    const sample = ac!.createBufferSource(),
      eq = ac!.createBiquadFilter(),
      amp = ac!.createGain(),
      at = offset + delay
    sample.buffer = src!
    eq.type = 'bandpass'
    eq.frequency.setValueAtTime(freq, at)
    eq.frequency.exponentialRampToValueAtTime(end, at + length)
    eq.Q.value = band
    amp.gain.setValueAtTime(0.0001, at)
    amp.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.014, length * 0.21))
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
    sample.connect(eq)
    eq.connect(amp)
    const pan = ac!.createStereoPanner?.()
    if (pan) {
      pan.pan.value = side
      amp.connect(pan)
      pan.connect(main!)
    } else amp.connect(main!)
    sample.onended = () => {
      sample.disconnect()
      eq.disconnect()
      amp.disconnect()
      pan?.disconnect()
    }
    sample.start(at, Math.random() * 0.09, length)
  }
  if (cue === 'step') {
    layer(0, 0.16, 150 + Math.random() * 38, soft ? 0.19 : 0.36, 0.65, 72)
    layer(0.029, 0.135, soft ? 620 : 1400, 0.043, 0.83, 412)
  } else if (cue === 'door') {
    layer(0, 0.083, 2480, 0.099)
    layer(0.027, 0.15, 441, 0.32)
    layer(0.078, 0.38, 530, 0.087, 9, 282)
    layer(0.31, 0.204, 161, 0.49, 0.83, 88)
  } else if (cue === 'channel') layer(0, 0.16, 4410, 0.068, 0.44, 738)
  else if (cue === 'stick') {
    layer(0, 0.083, 3150, 0.1, 2.4)
    layer(0.035, 0.31, 710, 0.08, 0.76, 1840)
  } else if (cue === 'box') {
    layer(0, 0.27, 405, 0.23)
    layer(0.104, 0.27, 1453, 0.087, 0.68, 480)
  } else if (cue === 'tear' || cue === 'rustle') {
    const n = cue === 'tear' ? 16 : 6
    for (let i = 0; i < n; i++)
      layer(i * 0.014, 0.053, 1800 + Math.random() * 3800, 0.038 + Math.random() * 0.061)
  } else {
    layer(0, 0.052, 2083, 0.091)
    layer(0.019, cue === 'frame' ? 0.18 : 0.079, 575, 0.16, 1.7, 318)
  }
}
