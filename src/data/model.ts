export type MemberId = `S${string}`
export type VideoKind = 'signal' | 'stage' | 'fancam' | 'official' | 'fan'
export type EventKind = 'release' | 'tour' | 'broadcast' | 'award' | 'event' | 'milestone' | 'objekt' | 'photo' | 'birthday' | 'notice'
export type EventStatus = 'confirmed' | 'announced' | 'cancelled' | 'postponed'

export interface ImageRef {
  image?: string
  high?: string
  original?: string
  source: string
  credit?: string
  license?: string
  unavailable?: boolean
}

export interface Member {
  id: MemberId
  index: number
  ko: string
  en: string
  ja: string
  fullName: string
  fullNameEn: string
  color: string
  colorName: string
  birth: string
  reveal: string
  revealSource: string
  revealVideo: string
  representative: string
  slug: string
  officialPost?: string
  officialDate?: string
  portrait: ImageRef
  feature?: { label: string; url: string }
  room: { title: string; accent: string; action: string; rest: number; note: string; essay: string[]; material?: string; colour?: string }
}

interface Linkable {
  id: string
  title: string
  date?: string
  members: MemberId[]
  era?: string
  dimension?: string
}

export interface Photo extends Linkable, ImageRef {
  roomPost?: { posted:string; tagged:MemberId[] }
  evidence?:string
  sameAs?:string
  dateBasis?:'blog'
  publishedSource?:string
  albumOriginal?:string
  kind: 'photo'
  collection?: 'concept' | 'editorial' | 'archive' | 'stage' | 'behind' | 'polaroid' | 'twitter' | 'x-post' | 'instagram' | 'sns' | 'fan' | 'official'
  gallery?: string
  origin?: string
  reference?: boolean
  year?: string
}

export interface Objekt extends Linkable, ImageRef {
  kind: 'objekt'
  season: string
  klass: string
  serial: string
  back?: string
  colour?: string
}

export interface BroadcastCut {
  edition?:'full'|'encore'
  show:string
  song:string
  cut:'stage'|'group'|'focus'
}
export interface Video extends Linkable {
  evidence?:string
  catalogGenre?:string
  memberBasis?:string
  credit220?:'broadcast'|'unit'|'episode'|'title'|'source'
  descriptionState?:'none'|'roster'|'review'
  shortForm?:boolean
  series?:'hayeon'|'chaeyeon'|'naseojiyu'
  fanFocus?:boolean
  focusBatch?:'19.3'
  signalGuide?:{series:'SIGNAL'|'WEEKLY'|'SSSIGNAL';no:number}
  programmeBatch?:'19.4'
  alternateIds?:string[]
  dateBasis?:'title'|'published'
  published?:string
  broadcast?:BroadcastCut
  kind: VideoKind
  official: boolean
  rss?: boolean
  channel?: string
  signalKind?: string
  tagged?: MemberId[]
  unavailable?: boolean
}

export interface Activity extends Linkable {
  date: string
  type: EventKind
  source: string
  status: EventStatus
  detail?: string
  featured?: boolean
  countdown?: boolean
  time?: string
  endTime?: string
  stageVideo?: string
  camVideo?: string
  localDate?: boolean
  chemistryEvidence?: 'first-meeting' | 'house-entry'
}

export interface Gravity {
  id: string
  date: string
  type: 'grand' | 'event'
  title: string
  topic: string
  candidates: string[]
  result: string
  source: string
}

export interface Dimension extends Linkable {
  date: string
  kind: string
  dateKind?: string
  highlight?: string
  source: string
}

export interface Track {
  title: string
  source?: string
  video?: string
  lead: boolean
  members: MemberId[]
  credits: { member: MemberId; roles: string[]; source?: string }[]
}

export interface Release extends Linkable {
  date: string
  artist: string
  source: string
  kind: string
  cover?: string
  upcoming?: boolean
  tracks: Track[]
}

export interface Archive {
  schema: 1
  photos: Photo[]
  objekts: Objekt[]
}
export interface Videos {
  schema: 1
  items: Video[]
}
export interface Coverage {
  schema: 1
  members: { id:MemberId; profile:boolean; dimensions:number; photos:number; videos:number }[]
  issues: { id:MemberId; field:'profile'|'dimension'|'photo'|'video' }[]
}
export interface Latest {
  schema: 1
  editorialDate: string
  asOf: string
  syncedAt?: string
  coverage?: Coverage
  events: Activity[]
  gravity: Gravity[]
  photos: Photo[]
  officialPortraits: Partial<Record<MemberId, Photo>>
  videos: Video[]
  totals: { photos: number; objekts: number; videos: number; signal: number }
  sources: { label: string; status: 'ok' | 'retained'; count?: number }[]
}
export type Datasets = { archive: Archive; videos: Videos; latest: Latest }
export type Dataset = keyof Datasets
export interface Core {
  verified: string
  officialProfile: string
  colorSource: string
  members: Member[]
  dimensions: Dimension[]
  releases: Release[]
}
