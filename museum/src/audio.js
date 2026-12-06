// Original, synthesized room tone. Nothing is streamed or sampled.
export const atmospheres = [
  [55,1.504,760,390], [61,1.190,900,600], [48,1.333,530,510], [73,1.5,1080,440],
  [52,2.007,410,350], [41,1.996,380,640], [58,1.493,890,590], [49,1.259,650,270],
  [65,1.507,620,370], [62,1.342,1100,540], [46,1.662,1320,270], [43,1.496,520,430],
  [56,1.335,980,300], [38,1.51,450,250], [50,1.27,700,480], [74,1.492,1010,350],
  [54,1.59,800,360], [67,1.347,1280,410], [47,1.51,850,490], [63,1.496,690,310],
  [58,1.674,910,415], [44,1.508,570,260], [51,1.329,780,460], [39,1.997,460,330],
]

export function createAudioDirector({ visualize = false } = {}) {
  let context, master, analyser, noise, active, fading
  let index = null
  let enabled = false
  let volume = .46
  let request = 0
  let idleTimer
  let disposed = false

  function initialize() {
    const SoundContext = window.AudioContext || window.webkitAudioContext
    if (!SoundContext) throw new Error('Web Audio unavailable')
    context = new SoundContext()
    master = context.createGain()
    master.gain.value = 0
    if (visualize) {
      analyser = context.createAnalyser()
      analyser.fftSize = 512
      analyser.smoothingTimeConstant = .79
      master.connect(analyser).connect(context.destination)
    } else master.connect(context.destination)
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const samples = noise.getChannelData(0)
    let previous = 0
    for (let i = 0; i < samples.length; i++) {
      previous = previous * .91 + (Math.random() * 2 - 1) * .09
      samples[i] = previous
    }
    for (let i = 0; i < 256; i++) {
      const ease = i / 256
      samples[i] *= ease
      samples[samples.length - i - 1] *= ease
    }
  }

  function detach(voice, immediate = false) {
    if (!voice) return
    for (const source of voice.sources) {
      source.onended = null
      if (immediate) source.stop()
      source.disconnect()
    }
    for (const node of voice.nodes) node.disconnect()
    if (voice === fading) fading = null
  }

  function removeVoice(seconds) {
    if (!active) return
    const voice = active
    active = null
    // Rapid navigation keeps one current voice and one release tail.
    detach(fading, true)
    if (!seconds) {
      detach(voice, true)
      return
    }
    const now = context.currentTime
    const envelope = voice.output.gain
    if (typeof envelope.cancelAndHoldAtTime === 'function') envelope.cancelAndHoldAtTime(now)
    else {
      const level = envelope.value
      envelope.cancelScheduledValues(now)
      envelope.setValueAtTime(level, now)
    }
    envelope.linearRampToValueAtTime(0, now + seconds)
    fading = voice
    voice.sources.at(-1).onended = () => detach(voice)
    for (const source of voice.sources) source.stop(now + seconds)
  }

  function raiseRoom() {
    if (disposed || !enabled || document.hidden || !context || context.state !== 'running' || active?.index === index) return
    removeVoice(.78)
    if (index === null) return
    const [frequency, ratio, air, release] = atmospheres[index]
    const now = context.currentTime
    const output = context.createGain()
    output.gain.value = 0
    output.connect(master)
    const airSource = context.createBufferSource()
    airSource.buffer = noise
    airSource.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = air
    filter.Q.value = .5
    airSource.connect(filter).connect(output)
    const tones = [frequency, frequency * ratio].map((f, i) => {
      const tone = context.createOscillator()
      const gain = context.createGain()
      tone.type = 'sine'
      tone.frequency.value = f
      tone.detune.value = i * 2
      gain.gain.value = i === 0 ? .027 : .015
      tone.connect(gain).connect(output)
      return { tone, gain }
    })
    active = {index, output, nodes:[filter,output,...tones.map(tone=>tone.gain)], sources:[...tones.map(tone=>tone.tone), airSource]}
    for (const source of active.sources) source.start(now)
    output.gain.setTargetAtTime(1, now, release / 1800)
  }

  async function toggle() {
    if (disposed) return false
    const token = ++request
    if (enabled) {
      disable()
      return false
    }
    if (!context) initialize()
    let wait
    try {
      await Promise.race([
        context.resume(),
        new Promise((_, reject) => { wait = setTimeout(() => reject(new Error('Audio resume timed out')),2200) }),
      ])
    } finally { clearTimeout(wait) }
    if (token !== request) return false
    if (document.hidden) {
      context.suspend().catch(() => {})
      return false
    }
    if (context.state !== 'running') throw new Error('Audio resume blocked')
    enabled = true
    master.gain.setTargetAtTime(volume * .75, context.currentTime, .13)
    raiseRoom()
    return true
  }

  function disable() {
    request++
    clearTimeout(idleTimer)
    enabled = false
    if (!context) return
    const now = context.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    removeVoice(0)
    detach(fading, true)
    context.suspend().catch(() => {})
  }

  async function onVisibility() {
    if (!context || !enabled) return
    if (document.hidden) {
      removeVoice(0)
      detach(fading, true)
      context.suspend().catch(() => {})
      return
    }
    if (index === null) return
    try {
      await context.resume()
      raiseRoom()
    } catch { /* The user can turn sound back on with the native button. */ }
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    get enabled() { return enabled },
    get volume() { return volume },
    get analyser() { return analyser },
    toggle,
    dispose() {
      if (disposed) return
      disposed = true
      document.removeEventListener('visibilitychange', onVisibility)
      disable()
      if (context && context.state !== 'closed') void context.close().catch(() => {})
      context = master = analyser = noise = undefined
    },
    setVolume(value) {
      volume = value
      if (enabled && context) master.gain.setTargetAtTime(volume * .75, context.currentTime, .06)
    },
    setRoom(roomIndex) {
      if (index === roomIndex) return
      index = roomIndex
      if (!enabled || !context) return
      clearTimeout(idleTimer)
      if (index === null) {
        removeVoice(.78)
        idleTimer = setTimeout(() => {
          if (index === null) context.suspend().catch(() => {})
        },845)
      } else if (context.state==='running') {
        raiseRoom()
      } else if (!document.hidden) {
        context.resume().then(raiseRoom).catch(() => {})
      }
    },
  }
}
