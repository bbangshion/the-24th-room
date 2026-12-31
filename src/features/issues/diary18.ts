import {validDay} from '../../app/dates'
import {validSpot,findSpot,sight,momentId,type Moment} from '../haus/moments'
import type {Diary} from './privateAlbum'

// The optional file is one entry. Its small JSON header and exact original images
// are separate parts, so the browser does not build a large base64 string.
type PhotoPart={size:number;type:string}
type Manifest=Omit<Diary,'photos'|'updated'>&{format:string;photos:PhotoPart[]}
const format='WAV-DIARY/1'
function check(yes:unknown):asserts yes{if(!yes)throw Error('Diary')}
function field(value:unknown,n:number){check(typeof value==='string'&&value.length<=n);return value}
function validate(row:Manifest){
 check(row.format===format&&/^[a-fA-F0-9-]{7,100}$/.test(field(row.key,100)))
 check(validDay(row.date)&&[0,1,2].includes(row.day)&&field(row.title,92).trim())
 check(Array.isArray(row.cards)&&row.cards.length<=6&&Array.isArray(row.photos)&&row.photos.length<=6)
 check(Array.isArray(row.stages)&&row.stages.length<=2000)
 const stages=row.stages.map((s):Moment=>{
  check(validSpot(s)&&validDay(s.date)&&findSpot(s))
  return {list:field(s.list,150),video:field(s.video,50),title:field(s.title,500),seat:field(s.seat,120),date:s.date,seconds:s.seconds,
    sight:sight(s.sight),when:Number.isSafeInteger(s.when)?s.when:undefined,pinned:s.pinned===true}
 })
 check(new Set(stages.map(momentId)).size===stages.length)
 const cards=row.cards.map(k=>field(k,240))
 check(new Set(cards).size===cards.length)
 return {key:row.key,updated:0,title:row.title,date:row.date,day:row.day,notes:field(row.notes,5000),seat:field(row.seat,42),stages,cards}
}
export function saveDiary(row:Diary,images:boolean){
 const {photos:originals,updated:_,...fields}=row
 const photos=images?originals:[]
 const header={...fields,format,photos:photos.map(({size,type})=>({size,type}))}
 validate(header)
 const text=new Blob([JSON.stringify(header)])
 check(text.size<2_000_000)
 const prefix=new ArrayBuffer(4)
 new DataView(prefix).setUint32(0,text.size)
 return new Blob([prefix,text,...photos],{type:'application/octet-stream'})
}
export async function readDiary(file:Blob):Promise<Diary>{
 check(file.size>4&&file.size<=50_000_004)
 const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
 let at=length+4
 check(length>0&&length<2_000_000&&file.size>=at)
 const header:Manifest=JSON.parse(await file.slice(4,at).text())
 const data=validate(header)
 const photos:Blob[]=[]
 for(const {size,type} of header.photos){
  check(Number.isSafeInteger(size)&&size>0&&size<=8_000_000&&at+size<=file.size)
  check(['image/png','image/jpeg','image/webp'].includes(type))
  const photo=file.slice(at,at+size,type)
  const bytes=new Uint8Array(await photo.slice(0,12).arrayBuffer())
  const tag=String.fromCharCode(...bytes)
  check(type==='image/png'?tag.startsWith('\x89PNG\r\n\x1a\n'):type==='image/jpeg'?tag.startsWith('\xff\xd8\xff'):tag.startsWith('RIFF')&&tag.slice(8)==='WEBP')
  const url=URL.createObjectURL(photo)
  try{
   const img=new Image()
   img.src=url
   await img.decode()
   check(img.naturalWidth>0&&img.naturalHeight>0)
  }finally{URL.revokeObjectURL(url)}
  photos.push(photo);at+=size
 }
 check(at===file.size)
 return {...data,photos}
}
