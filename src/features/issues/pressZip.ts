// PNG already uses DEFLATE. Store each image as-is, so there is never a second lossy encode.
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n&1)?(0xedb88320^(n>>>1)):n>>>1
  return n
})
function crc(a:Uint8Array){
  let c=0xffffffff
  for(let i=0;i<a.length;i++)c=table[(c^a[i])&255]^(c>>>8)
  return (c^0xffffffff)>>>0
}
export async function printDpi(b:Blob){
  const head=new Uint8Array(await b.slice(0,41).arrayBuffer())
  if(head.length!==41||head[0]!==137||head[1]!==80)throw Error('PNG')
  const out=new Uint8Array(21),d=new DataView(out.buffer)
  d.setUint32(0,9);d.setUint32(4,0x70485973)
  d.setUint32(8,11811);d.setUint32(12,11811);out[16]=1
  d.setUint32(17,crc(out.subarray(4,17)))
  // Some encoders already include a density chunk. Replace only that chunk.
  let at=33
  while(at+12<=b.size){
    const c=new DataView(await b.slice(at,at+8).arrayBuffer()),id=c.getUint32(4)
    if(id===0x70485973)return new Blob([b.slice(0,at),out,b.slice(at+12+c.getUint32(0))],{type:'image/png'})
    if(id===0x49444154)break
    at+=12+c.getUint32(0)
  }
  return new Blob([b.slice(0,33),out,b.slice(33)],{type:'image/png'})
}
export async function packPrints(items:{name:string;data:Blob}[]){
  const files:BlobPart[]=[],list:BlobPart[]=[]
  let offset=0,dirSize=0
  const date=new Date()
  for(const file of items){
    const name=new TextEncoder().encode(file.name),size=file.data.size
    const check=crc(new Uint8Array(await file.data.arrayBuffer()))
    const local=new Uint8Array(30),central=new Uint8Array(46),l=new DataView(local.buffer),c=new DataView(central.buffer)
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,2048,true)
    l.setUint16(10,date.getHours()*2048+date.getMinutes()*32+Math.floor(date.getSeconds()/2),true)
    l.setUint16(12,(date.getFullYear()-1980)*512+(date.getMonth()+1)*32+date.getDate(),true)
    l.setUint32(14,check,true);l.setUint32(18,size,true);l.setUint32(22,size,true);l.setUint16(26,name.length,true)
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);central.set(local.subarray(4),6);c.setUint32(42,offset,true)
    files.push(local,name,file.data);list.push(central,name);offset+=30+name.length+size;dirSize+=46+name.length
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer)
  e.setUint32(0,0x06054b50,true);e.setUint16(8,items.length,true);e.setUint16(10,items.length,true)
  e.setUint32(12,dirSize,true);e.setUint32(16,offset,true)
  return new Blob([...files,...list,end],{type:'application/zip'})
}
