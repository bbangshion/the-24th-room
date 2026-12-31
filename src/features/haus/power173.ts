// The device hints are optional. They only affect the room, never video playback.
export type Rate = 0 | 30 | 60 | 120
export function cadence(rate: Rate, mobile: boolean, low: boolean, economy: boolean, tier: number){
  if(rate) return mobile && rate === 120 ? 60 : rate
  return economy || (mobile && tier > 1) || (low && tier > 0) ? 30 : 60
}
export function intervalForStreet(restMs:number, mobile:boolean, low:boolean, tier:number, high:boolean){
  if (restMs >= (low ? 2800 : mobile ? 6000 : 20000)) return 0
  if (low || tier > 1) return 250
  if (mobile || tier || !high) return restMs >= 2400 ? 220 : 110
  return restMs >= 6000 ? 130 : 50
}
export class FrameClock {
  next = 0
  rate = 0
  due(now:number, rate:number, continuous:boolean){
    if(!continuous || this.rate!==rate || now-this.next>80) this.next=now
    this.rate=rate
    if(now+0.85<this.next)return false
    const period=1000/rate
    this.next += period
    if(this.next<now) this.next=now+period
    return true
  }
}
export function readRate():Rate{
  try{
    const n=Number(localStorage.getItem('haus.rate173'))
    if(n===30||n===60||n===120)return n
  }catch{}
  return 0
}
export function releaseAfter(mobile:boolean, low:boolean){
  return low?30000:mobile?60000:180000
}
export function deviceHints(){
  const n=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}}
  const mobile=matchMedia('(pointer:coarse)').matches || innerWidth<850
  const low=!!n.connection?.saveData || (n.deviceMemory??8)<=4 || (n.hardwareConcurrency||8)<=4
  return {mobile,low}
}
