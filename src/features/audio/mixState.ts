export const mixChannels = ['pad','crackle','rain','reverb'] as const
export type MixChannel = typeof mixChannels[number]
export type RoomMix = Record<MixChannel,number>
export const defaultMix:RoomMix = {pad:.7,crackle:.24,rain:.28,reverb:.2}
const key='the-24th-archive.room-mix.v1'
const isLevel=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)
export const level=(value:number)=>Math.max(0,Math.min(1,value))
export function readMix():RoomMix {
  try {
    const saved=JSON.parse(localStorage.getItem(key)??'null') as Partial<RoomMix>|null
    const mix={...defaultMix}
    for(const channel of mixChannels) {
      const value=saved?.[channel]
      if (isLevel(value)) mix[channel]=level(value)
    }
    return mix
  } catch { return {...defaultMix} }
}
export function saveMix(mix:RoomMix) {
  try { localStorage.setItem(key,JSON.stringify(mix)) }
  catch { /* The live sliders remain available when browser storage is disabled */ }
}
