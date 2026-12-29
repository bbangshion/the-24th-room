import { useEffect, useRef, useState } from 'react'
import { isAudible } from './foley'
import { openingDuration } from './arenaSeats'
import cheerUrl from './arenaCheers.mp3?url'

// A five-second excerpt with fades from the CC0 recording "Crowd cheer 2.wav"
// by deleted_user_2104797, https://freesound.org/people/deleted_user_2104797/sounds/346689/
// No concert audio is stored. Fetch only after an explicit gesture with effects enabled.
function crowdBus() {
  let ctx: AudioContext | undefined, buffer: Promise<AudioBuffer | null> | undefined
  let voice: AudioBufferSourceNode | undefined
  let revision = 0
  const pending = new AbortController()
  function stop() {
    revision++
    voice?.stop()
    voice?.disconnect()
    voice = undefined
  }
  function prime() {
    try {
      const ac = ctx ?? (ctx = new AudioContext({ latencyHint: 'interactive' }))
      if (ac.state === 'suspended') void ac.resume().catch(() => {})
      buffer ??= fetch(cheerUrl, { signal: pending.signal })
        .then((resp) => resp.arrayBuffer())
        .then((bytes) => ac.decodeAudioData(bytes))
        .catch(() => {
          buffer = undefined
          return null
        })
    } catch {
      /* Keep the visual opening even on a blocked audio device. */
    }
  }
  async function react(approach = false) {
    const id = revision,
      ac = ctx,
      at = performance.now(),
      data = await buffer
    if (
      id !== revision ||
      !ac ||
      ac.state !== 'running' ||
      document.hidden ||
      !data ||
      performance.now() - at > 900
    )
      return
    const node = ac.createBufferSource(),
      gain = ac.createGain()
    node.buffer = data
    let filter: BiquadFilterNode | undefined
    if (approach) {
      // The crowd is muffled behind concrete and opens out with the two leaves.
      const now = ac.currentTime
      filter = ac.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(440, now)
      filter.frequency.exponentialRampToValueAtTime(11000, now + 2.28)
      gain.gain.setValueAtTime(0.016, now)
      gain.gain.linearRampToValueAtTime(0.19, now + 2.25)
      gain.gain.linearRampToValueAtTime(0.0, now + 4.86)
      node.connect(filter).connect(gain)
    } else {
      gain.gain.value = 0.41
      node.connect(gain)
    }
    gain.connect(ac.destination)
    node.onended = () => {
      filter?.disconnect()
      gain.disconnect()
      node.disconnect()
      if (node === voice) voice = undefined
    }
    voice = node
    node.start()
  }
  // Short heel and sole transients. No network lookup or second audio context.
  let shoe: AudioBuffer | undefined
  let left = false
  function step(stairs: boolean) {
    const ac = ctx
    if (!ac || ac.state !== 'running' || document.hidden) return
    if (!shoe) {
      shoe = ac.createBuffer(1, Math.round(ac.sampleRate * 0.11), ac.sampleRate)
      const d = shoe.getChannelData(0)
      for (let i = 0; i < d.length; i++) {
        const time = i / ac.sampleRate
        d[i] =
          ((Math.random() - 0.5) * 0.32 + Math.sin(time * 566) * 0.19) * Math.exp(-time * 52) +
          (time > 0.034 ? (Math.random() - 0.5) * 0.15 * Math.exp((0.034 - time) * 66) : 0)
      }
    }
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain()
    src.buffer = shoe
    left = !left
    src.playbackRate.value = (stairs ? 1.23 : 1) * (left ? 1.041 : 0.959)
    filter.type = 'lowpass'
    filter.frequency.value = stairs ? 1630 : 960
    gain.gain.value = stairs ? 0.28 : 0.19
    src.connect(filter).connect(gain).connect(ac.destination)
    src.onended = () => {
      src.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    src.start()
  }
  return {
    step,
    prime,
    react,
    stop,
    dispose() {
      stop()
      pending.abort()
      if (ctx) void ctx.close().catch(() => {})
    },
  }
}

export function useOpening(playing: boolean, muted: boolean, unavailable: boolean, flat: boolean) {
  const [sound, setSound] = useState(() => {
    try {
      const choice = localStorage.getItem('wav15.arena.cheers')
      return choice == null ? isAudible() : choice === 'on'
    } catch {
      return false
    }
  })
  const [opened, setOpened] = useState<number | null>(null)
  const [ignition, setIgnition] = useState<number>()
  const waiting = useRef<(() => void) | null>(null)
  const pending = useRef(false)
  const audio = useRef<ReturnType<typeof crowdBus> | null>(null)
  function toggle() {
    try {
      localStorage.setItem('wav15.arena.cheers', sound ? 'off' : 'on')
    } catch {
      /* private mode */
    }
    if (sound) audio.current?.stop()
    else (audio.current ??= crowdBus()).prime()
    setSound(!sound)
  }
  function finish() {
    const start = waiting.current
    waiting.current = null
    if (!start) return
    setOpened(null)
    setIgnition(Number.POSITIVE_INFINITY)
    start()
  }
  function cancel() {
    waiting.current = null
    pending.current = false
    setOpened(null)
    setIgnition(undefined)
    audio.current?.stop()
  }
  function begin(start: () => void, resume = false) {
    cancel()
    if (resume) {
      setIgnition(Number.POSITIVE_INFINITY)
      start()
      return
    }
    if (sound) (audio.current ??= crowdBus()).prime()
    pending.current = true
    if (flat || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      start()
      return
    }
    waiting.current = start
    setOpened(performance.now())
  }
  useEffect(() => {
    if (opened === null) return
    if (flat) {
      finish()
      return
    }
    const id = window.setTimeout(finish, Math.max(0, opened + openingDuration - performance.now()))
    return () => window.clearTimeout(id)
  }, [opened, flat])
  useEffect(() => {
    const pause = () => {
      if (!document.hidden) return
      if (waiting.current) cancel()
      else {
        pending.current = false
        audio.current?.stop()
      }
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      document.removeEventListener('visibilitychange', pause)
      waiting.current = null
      audio.current?.dispose()
      audio.current = null
    }
  }, [])
  useEffect(() => {
    if (playing)
      setIgnition((old) => (old == null || old === Number.POSITIVE_INFINITY ? performance.now() : old))
    if (unavailable) pending.current = false
    if (!sound || !playing || muted || unavailable) audio.current?.stop()
    if (!playing || !pending.current || waiting.current) return
    pending.current = false
    if (sound && !muted && !unavailable) void audio.current?.react()
  }, [playing, muted, sound, unavailable, opened])
  function approach() {
    if (sound) (audio.current ??= crowdBus()).prime()
  }
  function throughDoor() {
    if (sound && !document.hidden) void audio.current?.react(true)
  }
  const step = (stairs: boolean) => audio.current?.step(stairs)
  return { step, opened, ignition, begin, finish, cancel, sound, toggle, approach, throughDoor }
}
