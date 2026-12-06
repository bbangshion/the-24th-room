import { thumbOf } from '../data/catalog'
import { LazyImage } from './ui'

export function VideoThumbnail({ id, unavailable, label = 'VIDEO' }: {id:string; unavailable?:boolean; label?:string}) {
  return <LazyImage src={unavailable ? undefined : thumbOf(id)} backup={unavailable ? undefined : thumbOf(id,'hqdefault')}
    alt="" label={label} className="video-thumbnail" aspect="16 / 9" fillEdges/>
}
