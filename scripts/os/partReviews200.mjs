import fs from 'node:fs'
import {archiveMVIds} from '../../src/data/pulseSources.ts'
import {check200} from '../../src/features/media/partCheck200.ts'

// File names and the editorial record must refer to the exact same video.
// Serialize only the whitelisted timing fields. No captions or personal data.
export function publicReviews200(films,lengths,dir='content/mv-reviews',{markRejected=false}={}){
  const records={}
  for(const film of films){
    if(!film.official||film.unavailable||!archiveMVIds.includes(film.id))continue
    const path=dir+'/'+film.id+'.json'
    if(!fs.existsSync(path))continue
    try{
      if(!fs.lstatSync(path).isFile()||fs.statSync(path).size>100000)throw Error('invalid file')
      const reviewed=check200(film,JSON.parse(fs.readFileSync(path,'utf8')),lengths[film.id])
      if(!reviewed)throw Error('invalid review')
      records[film.id]=reviewed.sheet
    }catch{
      // A present but rejected file must not silently become an ordinary preview.
      // Send only a sentinel, without captions or any of the rejected data.
      if(markRejected)records[film.id]=null
      console.warn('Skipping inconsistent or incomplete MV review',film.id)
    }
  }
  return records
}
