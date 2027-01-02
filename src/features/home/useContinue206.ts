import {useEffect,useState,useSyncExternalStore} from 'react'
import {href} from '../../app/routes'
import {useWav} from '../../app/wavState'
import {kstDay} from '../../app/dates'
import {inHistory} from '../../components/Cards'
import {DataSyncService} from '../../data/DataSyncService'
import {lastMoment,resumeKey} from '../records/resume'

const {videos}=DataSyncService
const idle=()=>()=>{}

// The local record is a pointer, never a title, thumbnail or proof of availability.
export function useContinue206(){
  const [moment,set]=useState(lastMoment)
  const {watched}=useWav()
  const id=moment?.sec?moment.id:null
  const feed=useSyncExternalStore(id?videos.subscribe:idle,videos.get)
  useEffect(()=>{
    function update(e:Event){
      if('key' in e&&e.key&&e.key!==resumeKey)return
      set(lastMoment())
    }
    const events=['wav:resume','storage','pageshow']
    events.forEach(key=>window.addEventListener(key,update))
    return ()=>events.forEach(key=>window.removeEventListener(key,update))
  },[])
  useEffect(()=>{if(id)void videos.refresh()},[id])
  if(!id||!moment||feed.status!=='live')return null
  // Alternate uploads can have a different cut or preroll. Do not transfer times.
  const video=feed.value.items.find(v=>v.id===id)
  if(!video||video.unavailable||inHistory(video,watched)||
    (video.date&&video.date>kstDay())||(video.published&&Date.parse(video.published)>Date.now()))return null
  return {video,seconds:moment.sec,url:href('media','all',{video:id,at:String(moment.sec)})}
}
