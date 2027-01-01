import {load} from 'cheerio'
import {fetchBody} from './network.mjs'
const channel='UCe52oeb7Xv_KaJsEzcKXJJg'
const stageDay='2026-12-31'
const date=stamp=>new Date(Date.parse(stamp)+9*3600000).toISOString().slice(0,10)

// The MBCkpop channel ID, show, artist and both songs must all match.
// Do not trust the channel display name or a user-provided title by itself.
export function mbc191(xml,day){
 const $=load(xml,{xml:true})
 if($('feed > author > uri').text()!=='https://www.youtube.com/channel/'+channel)return
 for(const row of $('entry').toArray()){
  const title=$(row).children('title').text().trim()
  const id=$(row).find('yt\\:videoId').text()
  const published=$(row).children('published').text()
  if($(row).find('yt\\:channelId').text()!==channel||!/^[-\w]{11}$/.test(id)||
    !Number.isFinite(Date.parse(published))||date(published)<stageDay||date(published)>day||
    $(row).find('link[rel="alternate"]').attr('href')!=='https://www.youtube.com/watch?v='+id)continue
  if(!/2026\s*MBC\s*가요대제전/i.test(title)||!/트리플에스|\btriple\s?s\b/i.test(title)||
     !/Andless|앤들리스/i.test(title)||!/Baby\s*Flower|베이비\s*플라워/i.test(title)||
     /직캠|예고|teaser|shorts|behind|리허설|비하인드|preview|fancam/i.test(title))continue
  return {id,title,published,date:stageDay,dateBasis:'title',channel:'MBCkpop',official:true,kind:'stage',members:[]}
 }
}
export async function findStage191(events,day){
 if(day<stageDay||day>'2027-01-31'||events.some(e=>e.id==='mbc-gayo-2026'&&e.stageVideo))return
 try{
  const feed=await fetchBody('https://www.youtube.com/feeds/videos.xml?channel_id='+channel,{limit:1_000_000,timeout:5000})
  return mbc191(feed.toString('utf8'),day)
 }catch{console.warn('MBCkpop metadata unavailable · existing schedule retained')}
}
export function stages191(events,items,fresh){
 const byId=new Map(items.map(v=>[v.id,v]))
 const kbs=events.find(e=>e.id==='kbs-festival'&&e.date==='2026-12-18')
 if(kbs)for(const [id,kind,field] of [['H3-JWriM7vg','stage','stageVideo'],['BmzLocJLKtU','fancam','camVideo']]){
  const v=byId.get(id)
  if(!v||v.date!==kbs.date||v.channel!=='KBS Kpop'||v.unavailable){delete kbs[field];continue}
  Object.assign(v,{official:true,kind})
  kbs[field]=id
 }
 const mbc=events.find(e=>e.id==='mbc-gayo-2026'&&e.date===stageDay)
 if(!mbc)return
 if(fresh){
  const old=byId.get(fresh.id)
  if(old){
   Object.assign(old,{official:true,kind:'stage',channel:fresh.channel,date:stageDay,dateBasis:'title'})
   if(fresh.published)old.published=fresh.published
  }
  else {items.unshift(fresh);byId.set(fresh.id,fresh)}
  mbc.stageVideo=fresh.id
 }
 const clip=byId.get(mbc.stageVideo)
 if(!clip||clip.unavailable||clip.channel!=='MBCkpop'||clip.date!==stageDay)delete mbc.stageVideo
 else Object.assign(clip,{official:true,kind:'stage'})
}
