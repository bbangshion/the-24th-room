import type {Objekt} from '../../data/model'
import {media} from '../../data/DataSyncService'
export async function cardPhoto(card:Objekt){
 const sources=[...new Set([card.image,card.high,card.original].map(media).filter((v):v is string=>!!v))]
 for(const url of [...sources,...sources.slice(0,1)]){
  const image=new Image()
  image.crossOrigin='anonymous'
  image.referrerPolicy='no-referrer'
  const ready=await new Promise<boolean>(resolve=>{
   const finish=(ok:boolean)=>{clearTimeout(timer);image.onload=image.onerror=null;if(!ok)image.removeAttribute('src');resolve(ok)}
   const timer=setTimeout(()=>finish(false),4800)
   image.onload=()=>finish(image.naturalWidth>0)
   image.onerror=()=>finish(false)
   image.src=url
  })
  if(ready)return image
 }
}
