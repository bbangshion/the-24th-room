export type WebmFrame = { time: number; bytes: Uint8Array<ArrayBuffer>; key: boolean }
type Part = Uint8Array<ArrayBuffer> | Blob

function uint(value:number, bytes=1):Uint8Array<ArrayBuffer> {
  while(value >= 256**bytes) bytes++
  const out=new Uint8Array(bytes)
  for(let i=bytes-1;i>=0;i--){
    out[i]=value%256
    value=Math.floor(value/256)
  }
  return out
}
function bytesSize(size:number) {
  let width=1
  while(size>=2**(7*width)-1) width++
  const encoded=uint(size,width)
  encoded[0]|=1<<(8-width)
  return encoded
}
const sizeOf=(part:Part)=>part instanceof Blob?part.size:part.byteLength
function element(id:number,...payload:Part[]) {
  return new Blob([uint(id),bytesSize(payload.reduce((total,p)=>total+sizeOf(p),0)),...payload])
}
const scalar=(id:number,n:number)=>element(id,uint(n))
const ascii=(id:number,value:string)=>element(id,new TextEncoder().encode(value))
function number64(value:number) {
  const data=new DataView(new ArrayBuffer(8))
  data.setFloat64(0,value,false)
  return new Uint8Array(data.buffer)
}

export function muxVp8(frames:readonly WebmFrame[], width:number, height:number, fps:number, durationMs:number) {
  if(!frames[0]?.key || !Number.isInteger(width) || !Number.isInteger(height) || width<1 || height<1 || fps<=0 || durationMs<=0)
    throw new Error('Invalid video stream')
  const header=element(0x1a45dfa3,scalar(0x4286,1),scalar(0x42f7,1),scalar(0x42f2,4),scalar(0x42f3,8),
    ascii(0x4282,'webm'),scalar(0x4287,2),scalar(0x4285,2))
  const info=element(0x1549a966,scalar(0x2ad7b1,1_000_000),element(0x4489,number64(durationMs)),
    ascii(0x4d80,'THE 24TH PLATFORM'),ascii(0x5741,'THE 24TH PLATFORM'))
  const video=element(0xe0,scalar(0xb0,width),scalar(0xba,height))
  const tracks=element(0x1654ae6b,element(0xae,scalar(0xd7,1),scalar(0x73c5,1),scalar(0x83,1),scalar(0x9c,0),
    ascii(0x86,'V_VP8'),scalar(0x23e383,Math.round(1e9/fps)),video))
  const clusters:Blob[]=[]
  let clusterStart=0,last=-1
  let blocks:Blob[]=[]
  function seal() {
    if (blocks.length) clusters.push(element(0x1f43b675,scalar(0xe7,clusterStart),...blocks))
    blocks=[]
  }
  for(const frame of frames){
    const ms=Math.round(frame.time/1000)
    if(!Number.isFinite(ms)||ms<last||ms>=durationMs||!frame.bytes.length) throw new Error('Invalid frame')
    if(frame.key){seal();clusterStart=ms}
    const offset=ms-clusterStart
    if(offset>32767) throw new Error('Frame outside the cluster')
    blocks.push(element(0xa3,new Uint8Array([0x81,offset>>8,offset&255,frame.key?0x80:0]),frame.bytes))
    last=ms
  }
  seal()
  return new Blob([header,element(0x18538067,info,tracks,...clusters)],{type:'video/webm'})
}
