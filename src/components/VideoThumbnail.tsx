import {thumbOf} from '../data/catalog'
import {LazyImage} from './ui'

export function VideoThumbnail({id,unavailable,label='VIDEO',large=false}:{id:string;unavailable?:boolean;label?:string;large?:boolean}){
  const high=thumbOf(id,'hqdefault')
  const low=thumbOf(id)
  const save=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  const src=save?low:large?thumbOf(id,'maxresdefault'):high
  return <LazyImage src={unavailable?undefined:src} backup={unavailable?undefined:src===high?low:high}
    alt="" label={label} className="video-thumbnail" aspect="16 / 9" fillEdges/>
}
