import { atmospheres } from '../../../museum/src/audio.js'
import type { RoomMix } from './mixState'

function hold(param:AudioParam,now:number) {
  if (typeof param.cancelAndHoldAtTime==='function') param.cancelAndHoldAtTime(now)
  else {
    const value=param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(value,now)
  }
}
function glide(param:AudioParam,value:number,now:number,tau=.055) {
  hold(param,now)
  param.setTargetAtTime(value,now,tau)
}

export function createSoundscape(context:AudioContext) {
  const graph:AudioNode[]=[]
  const sources:AudioScheduledSourceNode[]=[]
  let live=false,disposed=false,room=-1,bank=1,volume=.46
  const own=<T extends AudioNode>(node:T):T=>{graph.push(node);return node}
  const gain=(value=0)=>{const node=own(context.createGain());node.gain.value=value;return node}
  const tone=(frequency:number,damping:number,output:AudioNode)=>{
    const node=own(context.createOscillator())
    node.type='sine'
    node.frequency.value=frequency
    node.detune.value=damping
    node.connect(output)
    node.start()
    sources.push(node)
    return node
  }
  let seed=0x6f44612b
  function sample(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296*2-1
  }
  const pad=gain(),crackle=gain(),rain=gain(),wet=gain(),stamp=gain()
  const sum=gain(1),master=gain(),send=gain(.4)
  const ambience=[pad,crackle,rain,stamp]
  for(const node of ambience) {node.connect(sum);node.connect(send)}
  const reverb=own(context.createConvolver())
  reverb.normalize=false
  const impulse=context.createBuffer(2,Math.ceil(context.sampleRate*.36),context.sampleRate)
  for(let channel=0;channel<2;channel++){
    const data=impulse.getChannelData(channel)
    for(let i=32;i<data.length;i++){
      const envelope=(1-i/data.length)**2.9
      data[i]=sample()*envelope*.055
    }
  }
  reverb.buffer=impulse
  send.connect(reverb).connect(wet).connect(sum)
  const compressor=own(context.createDynamicsCompressor())
  compressor.threshold.value=-22
  compressor.knee.value=12
  compressor.ratio.value=3
  const analyser=own(context.createAnalyser())
  analyser.fftSize=512
  analyser.smoothingTimeConstant=.78
  sum.connect(compressor).connect(master).connect(analyser).connect(context.destination)

  const voices=Array.from({length:2},()=>{
    const bus=gain(), upper=gain(.57)
    bus.connect(pad)
    upper.connect(bus)
    return {bus, first:tone(54,0,bus), second:tone(82,2,upper)}
  })
  const hammer=gain()
  hammer.connect(stamp)
  const chord=[0,1,2].map(index=>tone(220,0,hammer))
  function noise(kind:'rain'|'crackle',output:GainNode) {
    const duration=kind==='rain'?3:2.7
    const dataBuffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate)
    const samples=dataBuffer.getChannelData(0)
    let smoothed=0, pop=0
    for(let i=0;i<samples.length;i++){
      const raw=sample()
      smoothed=smoothed*.74+raw*.26
      pop=raw>.996 && kind==='crackle'?raw:pop*.81
      const edge=Math.min(1,i/96,(samples.length-1-i)/96)
      samples[i]=edge*(kind==='rain'?smoothed*.8:raw*.07+pop*.62*sample())
    }
    const source=own(context.createBufferSource())
    source.buffer=dataBuffer
    source.loop=true
    const filter=own(context.createBiquadFilter())
    filter.type=kind==='rain'?'lowpass':'highpass'
    filter.frequency.value=kind==='rain'?950:1100
    filter.Q.value=.33
    source.connect(filter).connect(output)
    source.start()
    sources.push(source)
    return filter
  }
  const rainFilter=noise('rain',rain)
  noise('crackle',crackle)

  function setRoom(index:number) {
    if(disposed || index===room || !atmospheres[index]) return
    room=index
    const [base,ratio,air]=atmospheres[index]
    const now=context.currentTime
    const previous=voices[bank]
    bank=1-bank
    const next=voices[bank]
    glide(previous.bus.gain,0,now,.19)
    glide(next.first.frequency,base,now,.075)
    glide(next.second.frequency,base*ratio,now,.075)
    glide(next.bus.gain,1,now,.19)
    glide(rainFilter.frequency,Math.max(420,air*1.35),now,.12)
  }
  function setMix(mix:RoomMix){
    if(disposed) return
    const now=context.currentTime
    glide(pad.gain,mix.pad*.084,now)
    glide(crackle.gain,mix.crackle*.12,now)
    glide(rain.gain,mix.rain*.115,now)
    glide(wet.gain,mix.reverb*.37,now)
    glide(stamp.gain,.32,now)
  }
  function hush(){
    const now=context.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0,now)
    hammer.gain.cancelScheduledValues(now)
    hammer.gain.setValueAtTime(0,now)
  }
  function visibility(){
    if (!live || disposed) return
    if (document.hidden) { hush(); void context.suspend().catch(()=>undefined) }
    else void context.resume().then(()=>{
      if (live && !disposed && !document.hidden) glide(master.gain,volume*.78,context.currentTime,.07)
    }).catch(()=>undefined)
  }
  document.addEventListener('visibilitychange',visibility)

  return {
    get analyser(){ return analyser },
    get enabled(){ return live },
    setRoom,setMix,
    setVolume(value:number){
      volume=value
      if (live && !disposed && !document.hidden) glide(master.gain,volume*.78,context.currentTime)
    },
    play(){
      if (disposed || context.state!=='running' || document.hidden) return false
      live=true
      glide(master.gain,volume*.78,context.currentTime,.07)
      return true
    },
    pause(){
      if(disposed) return
      live=false
      hush()
      void context.suspend().catch(()=>undefined)
    },
    playStamp(index:number){
      if (!live || disposed || document.hidden || context.state!=='running' || index<0 || index>=24) return
      const now=context.currentTime
      const root=130.81278265*2**(index/12)
      const third=index%2?3:4
      hold(hammer.gain,now)
      hammer.gain.linearRampToValueAtTime(0,now+.012)
      chord.forEach((node,i)=>node.frequency.setValueAtTime(root*2**([0,third,7][i]/12),now+.012))
      hammer.gain.linearRampToValueAtTime(.112,now+.076)
      hammer.gain.exponentialRampToValueAtTime(.0001,now+.68)
      hammer.gain.setValueAtTime(0,now+.7)
    },
    dispose(){
      if (disposed) return
      disposed=true;live=false
      document.removeEventListener('visibilitychange',visibility)
      for(const node of sources) {
        node.stop()
        if ('buffer' in node) (node as AudioBufferSourceNode).buffer=null
      }
      for(const node of graph) node.disconnect()
      sources.length=0;graph.length=0
      reverb.buffer=null
      void context.close().catch(()=>undefined)
    },
  }
}
export type Soundscape = ReturnType<typeof createSoundscape>
