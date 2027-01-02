// Reproducible, offline and explicit: node .../freeze.mjs <path to the 21.5 public data directory> > cohort.json
// Never invoked by CI. Do not redraw the cohort on a failure or on an archive refresh.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {archiveMVIds} from '../../data/pulseSources.ts'
const rank=(v)=>createHash('sha256').update('wav220/v1/'+v).digest('hex')
export function freeze(dir){
 const get=key=>JSON.parse(readFileSync(join(dir,key+'.json'),'utf8'))
 const {photos,objekts}=get('archive'),videos=get('videos').items
 const cohort=[]
 for(let i=1;i<=24;i++){
  const member='S'+String(i).padStart(2,'0')
  for(const [type,rows,n] of [['photo',photos,4],['video',videos,3],['objekt',objekts,3]]){
   const pool=rows.filter(r=>!r.unavailable&&r.members?.length===1&&r.members[0]===member)
     .map(r=>[rank(type+'/'+member+'/'+r.id),r]).sort(([x],[y])=>x<y?-1:x===y?0:1)
   if(pool.length<n)throw Error('Insufficient '+type+' '+member)
   for(const [,r]of pool.slice(0,n))cohort.push([member,type,r.id,r.date||null])
  }
 }
 const queue=videos.filter(x=>x.unavailable||!x.date).map(x=>[x.id,!x.date?'date':'unavailable'])
 const polls=Object.fromEntries(get('gravity').items.flatMap(g=>g.polls.map(p=>[p.id,p.choices.map(c=>c.chainId||'').filter(Boolean).sort()])).filter(([,x])=>x.length))
 const films=Object.fromEntries(archiveMVIds.map(id=>{const v=videos.find(x=>x.id===id);return [id,[v.title,[...v.members].sort(),v.channel]]}))
 return {source:'c05b4de351374f8382103d8b369f3499303e89e4',cohort,queue,polls,films}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(freeze(process.argv[2])))
