import { pulseJson } from '../../src/data/pulseSources.ts'
import { readFile } from 'node:fs/promises'
import type { Member, MemberId, Video, BroadcastCut } from '../../src/data/model.ts'

type Entry = BroadcastCut & {id:string;date:string;channel:string;member:MemberId|''}
type Identity=Pick<Member,'id'|'ko'|'en'>
const sources:ReadonlyArray<readonly [string,string,string,RegExp]>=[
  ['UCbD8EppRX3ZwJSou-TVo90A','Mnet K-POP','엠카운트다운',/엠카운트다운|M\s?COUNTDOWN/i],
  ['UCTQVIXvcHrR9jYoJ6qaBAow','M2','엠카운트다운',/M\s?COUNTDOWN|엠카운트다운/i],
  ['UCeLPm9yH_a_QH8n6445G-Ow','KBS Kpop','뮤직뱅크',/뮤직뱅크|music\s?bank/i],
  ['UCe52oeb7Xv_KaJsEzcKXJJg','MBCkpop','쇼! 음악중심',/음악중심|music\s?core|음중/i],
  ['UCS_hnpJLQTvBkqALgapi_4g','SBSKPOP X INKIGAYO','SBS 인기가요',/인기가요|inkigayo|SBS\s?\d{6}\s?방송/i],
  ['UCM3jwNRfl5-W8VzgT6DsaEQ','SBSKPOP ZOOM','SBS 인기가요',/인기가요|inkigayo/i],
  ['UCPde4guD9yFBRzkxk2PatoA','ALL THE K-POP','쇼챔피언',/쇼챔|show\s?champion/i],
  ['UCoRXPcv8XK5fAplLbk9PTww','THE K-POP','더 쇼',/더\s?쇼|the\s?show\b/i],
  ['UC_6zPf4uuteHFFctnQtEaXQ','ARIRANG K-POP','Simply K-Pop',/simply\s?k-?pop/i],
]
const object=(v:unknown):v is Record<string,unknown>=>!!v && typeof v==='object'&&!Array.isArray(v)
const label=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[<>\u0000-\u001f]/.test(v)
const validId=(v:unknown):v is string=>typeof v==='string' && /^[\w-]{11}$/.test(v)
function day(v:unknown):v is string {
  return typeof v==='string' && /^20\d\d-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0,10)===v && v>='2022-10-28'
}
function entry(v:unknown):v is Entry {
  return object(v) && validId(v.id) && day(v.date) && (v.edition===undefined||v.edition==='full'||v.edition==='encore') && label(v.channel,80) && label(v.song,120) && label(v.show,72) &&
    (v.cut==='focus'?typeof v.member==='string' && /^S(?:0[1-9]|1\d|2[0-4])$/.test(v.member)
      :(v.cut==='group'||v.cut==='stage')&&v.member==='')
}
export async function readBroadcasts():Promise<Entry[]> {
  const data:unknown=JSON.parse(await readFile(new URL('../../content/broadcast-index.json',import.meta.url),'utf8'))
  if (!object(data)||data.schema!==1||!Array.isArray(data.clips)||!data.clips.every(entry)||
      new Set(data.clips.map(row=>row.id)).size!==data.clips.length||
      new Set(data.clips.filter(row=>row.cut==='focus').map(row=>row.member)).size!==24)
    throw new Error('Invalid broadcast catalogue or missing member')
  return data.clips
}

// Require a broadcast date in the broadcaster's own title. Upload time is not airtime.
export function classifyBroadcast(channelId:string,id:string,title:string,until:string,members:readonly Identity[],songs:readonly string[]):Entry|null {
  const source=sources.find(row=>row[0]===channelId)
  if (!source||!validId(id)||!source[3].test(title)||!/triple\s?s\b|트리플에스/i.test(title)||
      /interview|퇴근|출근|리액션|인터뷰|엔딩|shorts|챌린지|미방분|직캠보고서|teaser|behind|비하인드|MC석|preview|1위\s*후보|relay dance|모음|compilation/i.test(title)) return null
  const dates=[...title.matchAll(/(?<!\d)(?:20)?(2\d)(?:[./-](\d{1,2})[./-](\d{1,2})|(\d{2})(\d{2}))(?!\d)/g)]
  if (dates.length!==1) return null
  const [,yy,mo,da,mm,dd]=dates[0]
  const date='20'+yy+'-'+(mo??mm).padStart(2,'0')+'-'+(da??dd).padStart(2,'0')
  if (!day(date)||date>until) return null
  const norm=title.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'")
  const tokens=norm.split(/[^\p{L}\p{N}]+/u)
  const names=members.filter(m=>tokens.includes(m.ko)||tokens.includes(m.en.toLowerCase()))
  if (names.length>1) return null
  const cam=/직캠|페이스캠|풀캠|포커스|fan\s?cam|face\s?cam|full\s?cam|k-choreo|focus|최애캠|플리캠/i.test(title)
  if (cam && !names.length && !/풀캠|full\s?cam|k-choreo|tripleS\s+직캠|트리플에스\s+직캠/i.test(title)) return null
  if (!cam && names.length) return null
  const song=songs.find(name=>name.split(/\s*[()]\s*/).some(part=>part.length>=2 &&
    norm.includes(part.toLowerCase().replace(/[’‘]/g,"'"))))
  if (!song) return null
  return {id,date,channel:source[1],show:source[2],song,cut:names.length?'focus':cam?'group':'stage',member:names[0]?.id??''}
}

async function discover(key:string,until:string,members:readonly Identity[],songs:string[],fetcher:typeof fetch) {
  const found:Entry[]=[]
  let skipped=0
  for (const [channelId] of sources) {
    const url=new URL('https://www.googleapis.com/youtube/v3/playlistItems')
    url.search=new URLSearchParams({part:'snippet,status',playlistId:'UU'+channelId.slice(2),maxResults:'50',
      fields:'items(snippet(resourceId(videoId),videoOwnerChannelId,title),status(privacyStatus))'}).toString()
    try {
      const res=await fetcher(url,{redirect:'error',headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(8500)})
      const payload=await pulseJson(res,400000)
      if (!object(payload)||!Array.isArray(payload.items)||!payload.items.length||payload.items.length>50) throw new Error()
      for (const item of payload.items) {
        if (!object(item)||!object(item.status)||item.status.privacyStatus!=='public'||!object(item.snippet)) continue
        const {resourceId,videoOwnerChannelId,title}=item.snippet
        if (!object(resourceId)||!validId(resourceId.videoId)||channelId!==videoOwnerChannelId||!label(title,200)) continue
        const row=classifyBroadcast(channelId,resourceId.videoId,title,until,members,songs)
        if (row&&entry(row)) found.push(row)
      }
    } catch {skipped++}
  }
  if (skipped) console.warn('Broadcast sources unavailable: '+skipped+' · earlier records retained')
  return found
}

export async function withBroadcasts(base:Video[],until:string,members:Identity[],tracks:string[],key='',fetcher:typeof fetch=fetch) {
  const records=await readBroadcasts()
  const songs=[...new Set([...records.map(v=>v.song),...tracks.filter(name=>label(name,120)&&name.length>=4)])].sort((a,b)=>b.length-a.length)
  const incoming=key?await discover(key,until,members,songs,fetcher):[]
  const byId=new Map(base.map(video=>[video.id,video]))
  const names=new Map(members.map(m=>[m.id,m.ko]))
  for (const row of [...incoming,...records]) {
    if (row.date>until) continue
    const prior=byId.get(row.id)
    if (prior?.kind==='signal'||prior?.official && prior.kind==='official') continue
    const {id,show,date,song,channel,cut,member}=row
    const label=member?names.get(member)+' · '+member:cut==='group'?'Full Cam':'Stage'
    byId.set(id,{...prior,id,date,channel,kind:member||cut==='group'?'fancam':'stage',official:false,
      members:member?[member]:[],title:song+' · '+label+' · '+show,broadcast:{show,song,cut,...(row.edition?{edition:row.edition}:{})}})
  }
  return [...byId.values()].sort((a,b)=>(b.date??'').localeCompare(a.date??'')||a.id.localeCompare(b.id))
}
