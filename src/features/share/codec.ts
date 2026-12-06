import LzString from 'lz-string'
import catalog from './catalog-v1.json' with { type:'json' }
import { maxCollectionLength, maxShareUrlLength, papers, validateSharedWav } from './shareModel.ts'
import type { SharedExhibit, SharedWav } from './shareModel'

// This ordered table is immutable. New IDs travel as literals in format 1.
const slots = new Map(catalog.map((id,index)=>[id,index]))
const format = [0x32,0x34,1,1]
const tokenPrefix = 'w1-'
const maxTokenLength = maxShareUrlLength
const maxDecodedBytes = 16_384
const dayMs = 86_400_000
const epoch = Date.parse('0000-01-01T00:00:00.000Z')
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8',{ fatal:true })

export class ShareUrlTooLong extends Error {}

function writeNumber(bytes: number[], value: number) {
  while (value >= 128) {
    bytes.push(value % 128 + 128)
    value = Math.floor(value / 128)
  }
  bytes.push(value)
}
function writeString(bytes: number[], text: string) {
  const raw = encoder.encode(text)
  writeNumber(bytes,raw.length)
  bytes.push(...raw)
}

class Reader {
  private offset = 0
  private readonly bytes: Uint8Array
  constructor(bytes: Uint8Array) { this.bytes=bytes }
  byte() {
    if (this.offset >= this.bytes.length) throw new Error('Truncated share')
    return this.bytes[this.offset++]
  }
  number() {
    let number = 0
    for (let shift = 0; shift <= 28; shift += 7) {
      const byte = this.byte()
      number += (byte & 127) * 2 ** shift
      if ((byte & 128) === 0) return number
    }
    throw new Error('Invalid number')
  }
  size(maximum: number) {
    const size = this.number()
    if (size > maximum) throw new Error('Invalid size')
    return size
  }
  string(maximum: number) {
    const size = this.size(maximum)
    if (this.offset + size > this.bytes.length) throw new Error('Truncated string')
    const value = decoder.decode(this.bytes.subarray(this.offset,this.offset+size))
    this.offset += size
    return value
  }
  get complete() { return this.offset===this.bytes.length }
}

function encodeCards(bytes: number[], values: readonly string[]) {
  const known: number[] = []
  const extras: string[] = []
  for (const id of values) {
    const index = slots.get(id)
    if (index===undefined) extras.push(id)
    else known.push(index)
  }
  known.sort((a,b)=>a-b)
  const mask = new Uint8Array(Math.ceil(((known.at(-1) ?? -1)+1)/8))
  const sparse: number[] = [0]
  writeNumber(sparse,known.length)
  let previous = -1
  for (const index of known) {
    mask[index>>3] |= 1 << (index & 7)
    writeNumber(sparse,index-previous)
    previous=index
  }
  const dense: number[] = [1]
  writeNumber(dense,mask.length)
  dense.push(...mask)
  bytes.push(...(dense.length<sparse.length?dense:sparse))
  writeNumber(bytes,extras.length)
  for (const id of extras) {
    writeString(bytes,id)
    if (bytes.length > maxDecodedBytes) throw new ShareUrlTooLong()
  }
}

function decodeCards(reader: Reader) {
  const ids: string[] = []
  const mode = reader.byte()
  if (mode===0) {
    const size = reader.size(catalog.length)
    let index = -1
    for (let slot = 0; slot < size; slot++) {
      const delta=reader.size(catalog.length)
      index+=delta
      if (!delta || index>=catalog.length) throw new Error('Invalid slot')
      ids.push(catalog[index])
    }
  } else if (mode===1) {
    const size=reader.size(Math.ceil(catalog.length/8))
    for (let offset=0;offset<size;offset++) {
      const byte=reader.byte()
      for (let bit=0;bit<8;bit++) if (byte & (1<<bit)) {
        const id=catalog[(offset<<3)+bit]
        if (!id) throw new Error('Invalid mask')
        ids.push(id)
      }
    }
  } else throw new Error('Unknown collection encoding')
  const extras=reader.size(maxCollectionLength-ids.length)
  for (let index=0;index<extras;index++) ids.push(reader.string(145))
  return ids
}

const roomNumber = (id: string) => Number(id.slice(1))
function roomId(value: number) {
  if (value<1 || value>24) throw new Error('Invalid room')
  return `s${String(value).padStart(2,'0')}`
}
function encodeExhibit(bytes: number[], exhibit: SharedExhibit) {
  writeString(bytes,exhibit.title)
  writeString(bytes,exhibit.intro)
  bytes.push(papers.indexOf(exhibit.paper),exhibit.music?roomNumber(exhibit.music):0,exhibit.stops.length)
  for (const stop of exhibit.stops) {
    const [first,second] = stop.split('-')
    bytes.push(roomNumber(first),second?roomNumber(second):0)
  }
}
function decodeExhibit(reader: Reader): SharedExhibit {
  const title=reader.string(240), intro=reader.string(880)
  const paper=papers[reader.byte()], music=reader.byte()
  const count=reader.size(12)
  const stops=[]
  for(let index=0;index<count;index++){
    const first=roomId(reader.byte()), second=reader.byte()
    stops.push(second?`${first}-${roomId(second)}`:first)
  }
  return { title,intro,paper,music:music?roomId(music):null,stops }
}

function checksum(bytes: Iterable<number>) {
  let value=2166136261
  for (const byte of bytes) value=Math.imul(value^byte,16777619)
  return value>>>0
}

export function encodeShare(input: SharedWav) {
  const state=validateSharedWav(input)
  const bytes=[...format,(state.owned.length?1:0)|(state.wish.length?2:0)|(state.exhibition?4:0)|(state.since?8:0)]
  if (state.owned.length) encodeCards(bytes,state.owned)
  if (state.wish.length) encodeCards(bytes,state.wish)
  if (state.exhibition) encodeExhibit(bytes,state.exhibition)
  if (state.since) writeNumber(bytes,(Date.parse(state.since+'T00:00:00.000Z')-epoch)/dayMs)
  const integrity=checksum(bytes)
  for(let shift=0;shift<32;shift+=8) bytes.push((integrity>>>shift)&255)
  if (bytes.length>maxDecodedBytes) throw new ShareUrlTooLong()
  const raw=String.fromCharCode(...bytes)
  const token=tokenPrefix+LzString.compressToBase64(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
  if (token.length>maxTokenLength) throw new ShareUrlTooLong()
  return token
}

export function decodeShare(token: string) {
  if (token.length>maxTokenLength || !token.startsWith(tokenPrefix) || !/^w1-[A-Za-z0-9_-]+$/.test(token))
    throw new Error('Invalid token')
  const encoded=token.slice(tokenPrefix.length).replace(/-/g,'+').replace(/_/g,'/')
  const raw=LzString.decompressFromBase64(encoded+'='.repeat((4-encoded.length%4)%4))
  if (!raw || raw.length>maxDecodedBytes || raw.length<9) throw new Error('Invalid payload')
  const bytes=Uint8Array.from(raw,character=>{
    const value=character.charCodeAt(0)
    if(value>255) throw new Error('Invalid byte')
    return value
  })
  const data=bytes.subarray(0,-4)
  const integrity=new DataView(bytes.buffer).getUint32(data.length,true)
  if (checksum(data)!==integrity) throw new Error('Invalid checksum')
  const reader=new Reader(data)
  if (!format.every(byte=>reader.byte()===byte)) throw new Error('Unknown share format')
  const flags=reader.byte()
  if (flags&~15) throw new Error('Invalid flags')
  const owned=flags&1?decodeCards(reader):[]
  const wish=flags&2?decodeCards(reader):[]
  const exhibition=flags&4?decodeExhibit(reader):undefined
  const since=flags&8?new Date(epoch+reader.size(3_652_424)*dayMs).toISOString().slice(0,10):undefined
  if (!reader.complete) throw new Error('Trailing payload')
  return validateSharedWav({version:1,owned,wish,since,exhibition})
}
