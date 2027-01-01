import type { Release,Video } from './model'
import { archiveMVIds } from './pulseSources.ts'

export type Film196 = Video & {artist: string; album: string; date:string}
const units = new Map([
  ['Fly Up','msnz neptune'],['Cameo Love','msnz moon'],
  ['Bubble Gum Girl','msnz sun'],['Q&A','msnz zenith'],
  ['Hit the Floor','Visionary Vision'],['Door','Aria'],
  ['Invincible','EVOLution'],['Girls’ Capitalism','LOVElution'],
  ['Cherry Talk','+(KR)ystal Eyes'],['Touch+','+(KR)ystal Eyes'],
  ['Generation','Acid Angel from Asia']
])

// Select only full videos already approved for the archive's MV chart.
export function musicIndex196(videos:Video[],releases:Release[]):Film196[] {
  const allowed = new Set(archiveMVIds)
  const found = new Map<string,Film196>()
  for(const video of videos){
    if(!allowed.has(video.id) || found.has(video.id) || video.unavailable || video.shortForm || !video.official)continue
    const release=releases.find(r=>r.tracks.some(t=>t.video===video.id))
    const track=release?.tracks.find(t=>t.video===video.id)
    const title=(track?.title||video.title.replace(/^.*?[‘“'](.+)[’”']\s+Official\s+MV$/i,'$1')).trim()
    const album=releases.find(r=>r.title===title&&!r.upcoming)??release
    const date=video.date||album?.date
    if(!title||!date)continue
    const unit=units.get(title)
    found.set(video.id,{
      id:video.id,title,date,kind:'official',official:true,catalogGenre:'mv',
      artist:unit?'tripleS '+unit:album?.artist||'tripleS',album:album?.id||'',
      members:video.members,alternateIds:video.alternateIds
    })
  }
  return [...found.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'en'))
}
